import { rinkeby, mainnet, goerli } from 'wagmi/chains'
import { Chain } from 'wagmi'

export const avalandche: Chain = {
  id: 43114,
  name: 'Avalanche C-Chain',
  network: 'avalanche',
  rpcUrls: {
    default: 'https://rpc.ankr.com/avalanche',
  },
  nativeCurrency: { name: 'Avalanche', symbol: 'AVAX', decimals: 18 },
  blockExplorers: {
    default: {
      name: 'snowtrace',
      url: 'https://snowtrace.io/',
    },
  },
}

export const avalandcheFuji: Chain = {
  id: 43113,
  name: 'Avalanche Fuji',
  network: 'avalanche-fuji',
  rpcUrls: {
    default: 'https://rpc.ankr.com/avalanche_fuji',
  },
  nativeCurrency: { name: 'Avalanche', symbol: 'AVAX', decimals: 18 },
  blockExplorers: {
    default: {
      name: 'snowtrace',
      url: 'https://testnet.snowtrace.io/',
    },
  },
  testnet: true,
}

export const fantomOpera: Chain = {
  id: 250,
  name: 'Fantom Opera',
  network: 'fantom',
  nativeCurrency: { name: 'Fantom', symbol: 'FTM', decimals: 18 },
  rpcUrls: {
    default: 'https://rpc.ftm.tools',
  },
  blockExplorers: {
    default: {
      name: 'FTMScan',
      url: 'https://ftmscan.com',
    },
  },
}

export const fantomTestnet: Chain = {
  id: 4002,
  name: 'Fantom Testnet',
  network: 'fantom-testnet',
  nativeCurrency: { name: 'Fantom', symbol: 'FTM', decimals: 18 },
  rpcUrls: {
    default: 'https://rpc.testnet.fantom.network',
  },
  blockExplorers: {
    default: {
      name: 'FTMScan',
      url: 'https://testnet.ftmscan.com',
    },
  },
  testnet: true,
}

const bscExplorer = { name: 'BscScan', url: 'https://bscscan.com' }

export const bsc: Chain = {
  id: 56,
  name: 'BNB Smart Chain',
  network: 'bsc',
  rpcUrls: {
    public: 'https://bsc-dataseed1.binance.org',
    default: 'https://bsc-dataseed1.binance.org',
  },
  blockExplorers: {
    default: bscExplorer,
    etherscan: bscExplorer,
  },
  nativeCurrency: {
    name: 'Binance Chain Native Token',
    symbol: 'BNB',
    decimals: 18,
  },
  multicall: {
    address: '0xcA11bde05977b3631167028862bE2a173976CA11',
    blockCreated: 15921452,
  },
}

export const bscTest: Chain = {
  id: 97,
  name: 'BNB Smart Chain Testnet',
  network: 'bsc-testnet',
  nativeCurrency: {
    decimals: 18,
    name: 'Binance Chain Native Token',
    symbol: 'tBNB',
  },
  rpcUrls: {
    public: 'https://data-seed-prebsc-1-s3.binance.org:8545',
    default: 'https://data-seed-prebsc-1-s3.binance.org:8545',
  },
  blockExplorers: {
    default: { name: 'BscScan', url: 'https://testnet.bscscan.com' },
  },
  multicall: {
    address: '0xcA11bde05977b3631167028862bE2a173976CA11',
    blockCreated: 17422483,
  },
  testnet: true,
}

export const fusnTestnet: Chain = {
  id: 725700,
  name: 'FusnChain Testnet',
  network: 'fusn-testnet',
  rpcUrls: {
    default: process.env.NEXT_PUBLIC_FUSN_TESTNET_RPC_URL || 'https://testnet.fusn.network',
    public: process.env.NEXT_PUBLIC_FUSN_TESTNET_RPC_URL || 'https://testnet.fusn.network',
  },
  nativeCurrency: {
    name: 'FusnChain Token',
    symbol: 'FUSN',
    decimals: 18,
  },
  blockExplorers: {
    default: {
      name: 'FusnScan Testnet',
      url: process.env.NEXT_PUBLIC_FUSN_TESTNET_SCAN_URL || 'https://testnet.scan.fusn.network',
    },
  },
  multicall: {
    address: '0x22B213dBDEf94Bc388b614987CE0146E84D4bbEe',
    blockCreated: 1,
  },
  testnet: true,
}

export const fusnMainnet: Chain = {
  id: 8379,
  name: 'FusnChain',
  network: 'fusn',
  rpcUrls: {
    default: process.env.NEXT_PUBLIC_FUSN_RPC_URL || 'https://rpc.fusn.network',
    public: process.env.NEXT_PUBLIC_FUSN_RPC_URL || 'https://rpc.fusn.network',
  },
  nativeCurrency: {
    name: 'Fusn',
    symbol: 'FUSN',
    decimals: 18,
  },
  blockExplorers: {
    default: {
      name: 'FusnScan',
      url: process.env.NEXT_PUBLIC_FUSN_SCAN_URL || 'https://scan.fusn.network',
    },
  },
  multicall: {
    address: '0x672e0035036f34c6D7615225f02C2AcF93A53c96',
    blockCreated: 1,
  },
}

export { rinkeby, mainnet, goerli }
