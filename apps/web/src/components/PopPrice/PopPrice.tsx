import React, { useMemo } from 'react'
import styled from 'styled-components'
import { Text, Skeleton } from '@pancakeswap/uikit'
import { useActiveChainId } from 'hooks/useActiveChainId'
import { ChainId } from '@pancakeswap/sdk'

export interface Props {
  color?: string
  fusnPriceUsd?: number
  popPriceUsd?: number
  showSkeleton?: boolean
}

const PriceLink = styled.a`
  display: flex;
  align-items: center;
  svg {
    transition: transform 0.3s;
  }
  :hover {
    svg {
      transform: scale(1.2);
    }
  }
`

const PopLogo = styled.img`
  width: 24px;
  height: 24px;
  border-radius: 50%;
  margin-right: 8px;
  object-fit: cover;
`

const PopPrice: React.FC<React.PropsWithChildren<Props>> = ({
  fusnPriceUsd,
  popPriceUsd,
  color = 'textSubtle',
  showSkeleton = true,
}) => {
  const { chainId } = useActiveChainId()
  
  const wfusnAddress = useMemo(() => {
    if (chainId === ChainId.FUSN) {
      return '0x39Da1EdC75798EAB229B7D92593E0a6684645A70'
    }
    if (chainId === ChainId.FUSN_TESTNET) {
      return '0xd04c65bF21ef6609663Cc2B1B9F5E4c1bd22C428'
    }
    return ''
  }, [chainId])
  
  if (chainId !== ChainId.FUSN && chainId !== ChainId.FUSN_TESTNET) {
    return null
  }

  const price = fusnPriceUsd ?? popPriceUsd

  return price && price > 0 ? (
    <PriceLink
      href={`/swap?outputCurrency=${wfusnAddress}`}
      target="_blank"
    >
      <PopLogo src="/images/tokens/wpop.png?v=2" alt="WFUSN" />
      <Text color={color} bold>{`$${price.toFixed(4)}`}</Text>
    </PriceLink>
  ) : showSkeleton ? (
    <Skeleton width={80} height={24} />
  ) : null
}

export default React.memo(PopPrice)
