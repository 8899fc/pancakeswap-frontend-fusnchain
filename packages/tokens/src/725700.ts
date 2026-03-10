import { ChainId, ERC20Token } from '@pancakeswap/sdk'

export const fusnTestnetTokens = {
  wfusn: new ERC20Token(
    ChainId.FUSN_TESTNET,
    '0xd04c65bF21ef6609663Cc2B1B9F5E4c1bd22C428',
    18,
    'WFUSN',
    'Wrapped FUSN',
    'https://fusn.network'
  ),
  usdt: new ERC20Token(
    ChainId.FUSN_TESTNET,
    '0x9373ee592e140058DfF4A956D67159D1c91b12B3',
    18,
    'USDT',
    'Tether USD',
    'https://tether.to'
  ),
}
