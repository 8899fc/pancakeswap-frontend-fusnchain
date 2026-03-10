import { BLOCKS_CLIENT, BLOCKS_CLIENT_ETH, INFO_CLIENT, INFO_CLIENT_ETH, INFO_CLIENT_FUSN, GRAPH_API_FUSN } from 'config/constants/endpoints'
import { infoClientETH, infoClient, infoStableSwapClient, infoClientFUSN } from 'utils/graphql'

import { ChainId } from '@pancakeswap/sdk'
import { ETH_TOKEN_BLACKLIST, PCS_ETH_START, PCS_V2_START, PCS_FUSN_START, TOKEN_BLACKLIST } from 'config/constants/info'

export type MultiChainName = 'BSC' | 'ETH' | 'FUSN'

export const multiChainQueryMainToken = {
  BSC: 'BNB',
  ETH: 'ETH',
  FUSN: 'FUSN',
}

export const multiChainBlocksClient = {
  BSC: BLOCKS_CLIENT,
  ETH: BLOCKS_CLIENT_ETH,
  FUSN: GRAPH_API_FUSN,
}

export const multiChainStartTime = {
  BSC: PCS_V2_START,
  ETH: PCS_ETH_START,
  FUSN: PCS_FUSN_START,
}

export const multiChainId = {
  BSC: ChainId.BSC,
  ETH: ChainId.ETHEREUM,
  FUSN: ChainId.FUSN,
}

export const multiChainPaths = {
  [ChainId.BSC]: '',
  [ChainId.ETHEREUM]: '/eth',
  [ChainId.FUSN]: '/fusn',
}

export const multiChainQueryClient = {
  BSC: infoClient,
  ETH: infoClientETH,
  FUSN: infoClientFUSN,
}

export const multiChainQueryEndPoint = {
  BSC: INFO_CLIENT,
  ETH: INFO_CLIENT_ETH,
  FUSN: INFO_CLIENT_FUSN,
}

export const multiChainScan = {
  BSC: 'BscScan',
  ETH: 'EtherScan',
  FUSN: 'FusnScan',
}

export const multiChainTokenBlackList = {
  BSC: TOKEN_BLACKLIST,
  ETH: ETH_TOKEN_BLACKLIST,
  FUSN: [],
}

export const getMultiChainQueryEndPointWithStableSwap = (chainName: MultiChainName) => {
  const isStableSwap = checkIsStableSwap()
  if (isStableSwap) return infoStableSwapClient
  return multiChainQueryClient[chainName]
}

export const checkIsStableSwap = () => window.location.href.includes('stableSwap')
