import { getAddress } from '@ethersproject/address'
import memoize from 'lodash/memoize'
import { ChainId, Token } from '@pancakeswap/sdk'

const mapping = {
  [ChainId.BSC]: 'smartchain',
  [ChainId.ETHEREUM]: 'ethereum',
}

const fusnLocalTokenLogos: { [address: string]: string } = {
  // FUSN 主网 (8379)
  '0x39Da1EdC75798EAB229B7D92593E0a6684645A70': '/images/chains/8379.png?v=1', // WFUSN uses FUSN icon
  '0x8512E197AFBd5a8e81a2FE836a64f94f8a519611': '/images/tokens/usdt.png?v=2', // USDT
  '0x5A108a944712A06E940cfe9590427190552d3957': '/images/tokens/luma.png?v=2', // LUMA
  // FUSN 测试网 (725700)
  '0xd04c65bF21ef6609663Cc2B1B9F5E4c1bd22C428': '/images/chains/8379.png?v=1', // WPOP uses FUSN icon
  '0x9373ee592e140058DfF4A956D67159D1c91b12B3': '/images/tokens/usdt.png?v=2', // USDT
}

const getTokenLogoURL = memoize(
  (token?: Token) => {
    if (!token) return null
    
    if (token.chainId === ChainId.FUSN || token.chainId === ChainId.FUSN_TESTNET) {
      const checksumAddress = getAddress(token.address)
      const logoPath = fusnLocalTokenLogos[checksumAddress]
      if (logoPath) {
        return logoPath
      }
      // 如果没有映射，尝试使用合约地址
      return `/images/tokens/${checksumAddress}.png`
    }
    
    // 对于其他链，使用 TrustWallet CDN
    if (mapping[token.chainId]) {
      return `https://assets-cdn.trustwallet.com/blockchains/${mapping[token.chainId]}/assets/${getAddress(
        token.address,
      )}/logo.png`
    }
    return null
  },
  (t) => (t ? `${t.chainId}#${t.address}` : 'undefined'),
)

export default getTokenLogoURL
