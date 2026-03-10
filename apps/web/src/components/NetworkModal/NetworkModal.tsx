import { ModalV2 } from '@pancakeswap/uikit'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { CHAIN_IDS } from 'utils/wagmi'
import { ChainId } from '@pancakeswap/sdk'
import { useMemo } from 'react'
import { useNetwork } from 'wagmi'
import { atom, useAtom } from 'jotai'
import { SUPPORT_ONLY_FUSN } from 'config/constants/supportChains'
import { UnsupportedNetworkModal } from './UnsupportedNetworkModal'
import { WrongNetworkModal } from './WrongNetworkModal'
import { PageNetworkSupportModal } from './PageNetworkSupportModal'

export const hideWrongNetworkModalAtom = atom(false)

export const NetworkModal = ({ pageSupportedChains = SUPPORT_ONLY_FUSN }: { pageSupportedChains?: number[] }) => {
  const { chainId, chain, isWrongNetwork } = useActiveWeb3React()
  const { chains } = useNetwork()
  const [dismissWrongNetwork, setDismissWrongNetwork] = useAtom(hideWrongNetworkModalAtom)
  const activeChainId = chain?.id ?? chainId

  const isFusnOnlyPage = useMemo(() => {
    return pageSupportedChains?.every((id) => id === ChainId.FUSN)
  }, [pageSupportedChains])

  const isPageNotSupported = useMemo(
    () => Boolean(activeChainId) && Boolean(pageSupportedChains.length) && !pageSupportedChains.includes(activeChainId),
    [activeChainId, pageSupportedChains],
  )

  const shouldShowWrongNetworkModal = useMemo(() => {
    if (!isWrongNetwork || dismissWrongNetwork || !chain) return false
    if (pageSupportedChains.includes(chain.id)) return false
    if (activeChainId && pageSupportedChains.includes(activeChainId)) return false
    return true
  }, [isWrongNetwork, dismissWrongNetwork, chain, activeChainId, pageSupportedChains])

  const currentChain = useMemo(() => chains.find((c) => c.id === activeChainId), [chains, activeChainId])

  if (isPageNotSupported && isFusnOnlyPage) {
    return (
      <ModalV2 isOpen closeOnOverlayClick={false}>
        <PageNetworkSupportModal />
      </ModalV2>
    )
  }

  if ((chain?.unsupported ?? false) || isPageNotSupported) {
    return (
      <ModalV2 isOpen closeOnOverlayClick={false}>
        <UnsupportedNetworkModal pageSupportedChains={pageSupportedChains?.length ? pageSupportedChains : CHAIN_IDS} />
      </ModalV2>
    )
  }

  if (shouldShowWrongNetworkModal && currentChain) {
    return (
      <ModalV2 isOpen closeOnOverlayClick onDismiss={() => setDismissWrongNetwork(true)}>
        <WrongNetworkModal currentChain={currentChain} onDismiss={() => setDismissWrongNetwork(true)} />
      </ModalV2>
    )
  }

  return null
}
