import { ChainId, ERC20Token } from '@pancakeswap/sdk'

export const fusnMainnetTokens = {
  wfusn: new ERC20Token(
    ChainId.FUSN,
    '0x39Da1EdC75798EAB229B7D92593E0a6684645A70',
    18,
    'WFUSN',
    'Wrapped FUSN',
    'https://fusn.network'
  ),
  usdt: new ERC20Token(
    ChainId.FUSN,
    '0x8512E197AFBd5a8e81a2FE836a64f94f8a519611',
    18,
    'USDT',
    'Tether USD',
    'https://tether.to'
  ),
  usdc: new ERC20Token(
    ChainId.FUSN,
    '0x23E535391Ab0fbb0C897f2264ad8EE26BBa65624',
    6,
    'USDC',
    'USD Coin',
    'https://www.circle.com/usdc'
  ),
  luma: new ERC20Token(
    ChainId.FUSN,
    '0x5A108a944712A06E940cfe9590427190552d3957',
    18,
    'LUMA',
    'Luma Protocol',
    'https://luma.fi'
  ),
  pf: new ERC20Token(
    ChainId.FUSN,
    '0xd68DAEe70de4c035768C3013bcd03814AE0BE53f',
    18,
    'PF',
    'PF Token',
    'https://fusn.network'
  ),
}
