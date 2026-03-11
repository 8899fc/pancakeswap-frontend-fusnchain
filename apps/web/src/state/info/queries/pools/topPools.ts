import { gql } from 'graphql-request'
import { useEffect, useState } from 'react'
import { getDeltaTimestamps } from 'utils/getDeltaTimestamps'
import {
  checkIsStableSwap,
  getMultiChainQueryEndPointWithStableSwap,
  MultiChainName,
  multiChainTokenBlackList,
} from '../../constant'
import { useGetChainName } from '../../hooks'

interface TopPoolsResponse {
  pairDayDatas: {
    id: string
  }[]
}

interface TopPoolsDirectResponse {
  pairs: {
    id: string
  }[]
}

/**
 * Initial pools to display on the home page
 */
const fetchTopPools = async (chainName: MultiChainName, timestamp24hAgo: number): Promise<string[]> => {
  // FUSN subgraph may not have reliable pairDayDatas yet, so query pairs directly.
  if (chainName === 'FUSN') {
    try {
      const query = gql`
        query topPools {
          pairs(
            first: 30
            where: { reserveUSD_gt: 0 }
            orderBy: reserveUSD
            orderDirection: desc
          ) {
            id
          }
        }
      `
      const data = await getMultiChainQueryEndPointWithStableSwap(chainName).request<TopPoolsDirectResponse>(query)
      return data.pairs.map((p) => p.id)
    } catch (error) {
      console.warn('fetchTopPools for FUSN', { chainName, timestamp24hAgo })
      console.error('Failed to fetch top pools for FUSN', error)
      return []
    }
  }

  const isStableSwap = checkIsStableSwap()
  let whereCondition = ''
  
  if (!isStableSwap) {
    switch (chainName) {
      case 'BSC':
        whereCondition = `where: { dailyTxns_gt: 300, token0_not_in: $blacklist, token1_not_in: $blacklist, date_gt: ${timestamp24hAgo} }`
        break
      default:
        whereCondition = `where: { date_gt: ${timestamp24hAgo}, token0_not_in: $blacklist, token1_not_in: $blacklist, dailyVolumeUSD_gt: 2000 }`
    }
  }
  try {
    const query = gql`
      query topPools($blacklist: [String!]) {
        pairDayDatas(
          first: 30
          ${whereCondition}
          orderBy: dailyVolumeUSD
          orderDirection: desc
        ) {
          id
        }
      }
    `
    const data = await getMultiChainQueryEndPointWithStableSwap(chainName).request<TopPoolsResponse>(query, {
      blacklist: multiChainTokenBlackList[chainName],
    })
    // pairDayDatas id has compound id "0xPOOLADDRESS-NUMBERS", extracting pool address with .split('-')
    const poolAddresses = data.pairDayDatas.map((p) => p.id.split('-')[0])
    return poolAddresses
  } catch (error) {
    console.error('Failed to fetch top pools', error)
    return []
  }
}

/**
 * Fetch top addresses by volume
 */
const useTopPoolAddresses = (): string[] => {
  const [topPoolAddresses, setTopPoolAddresses] = useState([])
  const [timestamp24hAgo] = getDeltaTimestamps()
  const chainName = useGetChainName()

  useEffect(() => {
    const fetch = async () => {
      const addresses = await fetchTopPools(chainName, timestamp24hAgo)
      setTopPoolAddresses(addresses)
    }
    if (topPoolAddresses.length === 0) {
      fetch()
    }
  }, [topPoolAddresses, timestamp24hAgo, chainName])

  return topPoolAddresses
}

export const fetchTopPoolAddresses = async (chainName: MultiChainName) => {
  const [timestamp24hAgo] = getDeltaTimestamps()

  const addresses = await fetchTopPools(chainName, timestamp24hAgo)
  return addresses
}

export default useTopPoolAddresses
