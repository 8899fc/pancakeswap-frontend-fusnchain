import { gql } from 'graphql-request'
import orderBy from 'lodash/orderBy'
// import { JsonRpcProvider } from '@ethersproject/providers' // 暂时未使用
import { multiChainBlocksClient, MultiChainName } from 'state/info/constant'
import { Block } from '../state/info/types'
import { multiQuery } from '../views/Info/utils/infoQueryHelpers'

const getBlockSubqueries = (timestamps: number[]) =>
  timestamps.map((timestamp) => {
    return `t${timestamp}:blocks(first: 1, orderBy: timestamp, orderDirection: desc, where: { timestamp_gt: ${timestamp}, timestamp_lt: ${
      timestamp + 600
    } }) {
      number
    }`
  })

const blocksQueryConstructor = (subqueries: string[]) => {
  return gql`query blocks {
    ${subqueries}
  }`
}

const FUSN_RPC_ENDPOINT = 'https://rpc.fusn.network'
const DEFAULT_FUSN_BLOCK_TIME_SECONDS = 3
const FUSN_BLOCK_SAMPLE_SPAN = 300
const FUSN_SUBGRAPH_MIN_BLOCK = 9999

const toHexBlock = (blockNumber: number) => `0x${blockNumber.toString(16)}`

const fusnRpcRequest = async <T>(method: string, params: unknown[]): Promise<T | null> => {
  try {
    const response = await fetch(FUSN_RPC_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method,
        params,
      }),
    })
    const payload = await response.json()
    if (payload?.error) {
      return null
    }
    return payload?.result ?? null
  } catch (error) {
    console.warn('FUSN RPC request failed', { method, error })
    return null
  }
}

const getFusnBlock = async (blockNumber: number): Promise<{ number: number; timestamp: number } | null> => {
  const result = await fusnRpcRequest<{ number: string; timestamp: string }>('eth_getBlockByNumber', [toHexBlock(blockNumber), false])
  if (!result?.number || !result?.timestamp) {
    return null
  }
  return {
    number: parseInt(result.number, 16),
    timestamp: parseInt(result.timestamp, 16),
  }
}

const getFusnChainHead = async (): Promise<{ number: number; timestamp: number } | null> => {
  const blockNumberHex = await fusnRpcRequest<string>('eth_blockNumber', [])
  if (!blockNumberHex) {
    return null
  }
  const blockNumber = parseInt(blockNumberHex, 16)
  return getFusnBlock(blockNumber)
}

// 获取 FUSN subgraph 的最大索引区块号
const getFusnMaxIndexedBlock = async (): Promise<number> => {
  // Some providers return HTTP 400 for this _meta request in browser.
  // Skip this probe and estimate blocks from RPC head directly.
  return 0
}

const getFusnAverageBlockTime = async (anchorBlock: number, anchorTimestamp: number): Promise<number> => {
  const sampleBlock = Math.max(1, anchorBlock - FUSN_BLOCK_SAMPLE_SPAN)
  if (sampleBlock === anchorBlock) {
    return DEFAULT_FUSN_BLOCK_TIME_SECONDS
  }
  const sampled = await getFusnBlock(sampleBlock)
  if (!sampled) {
    return DEFAULT_FUSN_BLOCK_TIME_SECONDS
  }
  const elapsedSeconds = Math.max(1, anchorTimestamp - sampled.timestamp)
  const elapsedBlocks = Math.max(1, anchorBlock - sampleBlock)
  return Math.max(1, elapsedSeconds / elapsedBlocks)
}

// 使用 RPC 估算时间戳对应的 FUSN 区块
const getFusnBlocksFromTimestamps = async (timestamps: number[]): Promise<Block[]> => {
  try {
    const maxIndexedBlock = await getFusnMaxIndexedBlock()
    const chainHead = await getFusnChainHead()

    if (!chainHead) {
      throw new Error('Cannot fetch FUSN chain head')
    }

    const anchorBlock = maxIndexedBlock > 0 ? Math.min(maxIndexedBlock, chainHead.number) : chainHead.number
    const anchorData = anchorBlock === chainHead.number ? chainHead : await getFusnBlock(anchorBlock)
    if (!anchorData) {
      throw new Error('Cannot fetch FUSN anchor block')
    }

    const avgBlockTime = await getFusnAverageBlockTime(anchorData.number, anchorData.timestamp)

    const blocks: Block[] = timestamps.map((timestamp) => {
      const deltaSeconds = Math.max(0, anchorData.timestamp - timestamp)
      const estimatedDeltaBlocks = Math.floor(deltaSeconds / avgBlockTime)
      const blockNumber = Math.max(FUSN_SUBGRAPH_MIN_BLOCK, anchorData.number - estimatedDeltaBlocks)
      return {
        timestamp: timestamp.toString(),
        number: blockNumber,
      }
    })

    return orderBy(blocks, (block) => block.number, 'desc')
  } catch (error) {
    console.error('Failed to estimate FUSN blocks from timestamps:', error)
    const fallbackBlocks = timestamps.map((timestamp, index) => ({
      timestamp: timestamp.toString(),
      number: Math.max(FUSN_SUBGRAPH_MIN_BLOCK, 100000 - index * 1000),
    }))
    return fallbackBlocks
  }
}

/**
 * @notice Fetches block objects for an array of timestamps.
 * @param {Array} timestamps
 */
export const getBlocksFromTimestamps = async (
  timestamps: number[],
  sortDirection: 'asc' | 'desc' | undefined = 'desc',
  skipCount: number | undefined = 500,
  chainName: MultiChainName | undefined,
): Promise<Block[]> => {
  // 如果 chainName 是 undefined，直接返回空数组避免错误
  if (!chainName) {
    console.warn('getBlocksFromTimestamps: chainName is undefined, returning empty array')
    return []
  }
  
  if (timestamps?.length === 0) {
    return []
  }

  // FUSN 的 subgraph 不支持 blocks 查询，使用 RPC 方式获取
  if (chainName === 'FUSN') {
    return getFusnBlocksFromTimestamps(timestamps)
  }
  
  // 检查是否支持区块查询
  if (!multiChainBlocksClient[chainName]) {
    console.warn(`Block queries not supported for chain: ${chainName}`)
    return []
  }
  
  const endpoint = multiChainBlocksClient[chainName]

  // 对于 FUSN，不应该到达这里，但如果到达了，直接使用 RPC 方式避免 CORS 错误
  if (endpoint.includes('8.218.219.213')) {
    console.warn('FUSN should use RPC fallback, not GraphQL blocks query')
    return getFusnBlocksFromTimestamps(timestamps)
  }

  // 最后的安全检查：如果端点是 BSC blocks 但当前 URL 包含 FUSN，强制使用 FUSN 方案
  if (endpoint.includes('pancakeswap/blocks') && window.location.href.includes('chainId=8379')) {
    console.warn('CRITICAL: Detected BSC blocks endpoint for FUSN URL, using FUSN fallback')
    return getFusnBlocksFromTimestamps(timestamps)
  }

  const fetchedData: any = await multiQuery(
    blocksQueryConstructor,
    getBlockSubqueries(timestamps),
    endpoint,
    skipCount,
  )

  const blocks: Block[] = []
  if (fetchedData) {
    // eslint-disable-next-line no-restricted-syntax
    for (const key of Object.keys(fetchedData)) {
      if (fetchedData[key].length > 0) {
        blocks.push({
          timestamp: key.split('t')[1],
          number: parseInt(fetchedData[key][0].number, 10),
        })
      }
    }
    // graphql-request does not guarantee same ordering of batched requests subqueries, hence manual sorting
    return orderBy(blocks, (block) => block.number, sortDirection)
  }
  return blocks
}
