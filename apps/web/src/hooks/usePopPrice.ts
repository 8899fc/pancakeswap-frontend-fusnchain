import { ChainId, ERC20Token } from '@pancakeswap/sdk'
import { useActiveChainId } from 'hooks/useActiveChainId'
import { useMemo } from 'react'
import { fusnTestnetTokens, fusnMainnetTokens, USDT } from '@pancakeswap/tokens'
import { usePriceByPairs } from './useBUSDPrice'

/**
 * Returns FUSN price in USD by querying WFUSN/USDT trading pair
 */
export const useFusnPrice = ({ forceMainnet: _forceMainnet = false } = {}): number => {
  const { chainId } = useActiveChainId()
  
  // 根据网络选择对应的代币
  const wfusn: ERC20Token | undefined = useMemo(() => {
    if (chainId === ChainId.FUSN) {
      return fusnMainnetTokens.wfusn
    }
    if (chainId === ChainId.FUSN_TESTNET) {
      return fusnTestnetTokens.wfusn
    }
    return undefined
  }, [chainId])

  const usdt: ERC20Token | undefined = useMemo(() => {
    if (chainId === ChainId.FUSN || chainId === ChainId.FUSN_TESTNET) {
      return USDT[chainId]
    }
    return undefined
  }, [chainId])

  // 通过 WFUSN/USDT 交易对获取价格
  const wfusnUsdtPrice = usePriceByPairs(usdt, wfusn)

  return useMemo(() => {
    if (wfusnUsdtPrice) {
      return parseFloat(wfusnUsdtPrice.toSignificant(6))
    }
    return 0
  }, [wfusnUsdtPrice])
}

export default useFusnPrice
