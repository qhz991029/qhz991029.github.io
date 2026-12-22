import { Box, Container, VStack, HStack, Text, Heading, Flex, Link,
  Image, Collapse, useDisclosure, Modal, ModalOverlay, ModalContent, ModalBody, ModalCloseButton,
  useColorModeValue } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import { selectedPublicationIds } from '@/site.config'
import { useLocalizedData } from '@/hooks/useLocalizedData'
import DynamicIcon from '../DynamicIcon'

const selectedPublicationOrder = new Map(
  Array.from(selectedPublicationIds).map((id, index) => [id, index])
)

const PublicationCard = ({ pub }: { pub: any }) => {
  const { t } = useTranslation()
  const { siteOwner } = useLocalizedData()
  const { isOpen: isAbstractOpen, onToggle: onToggleAbstract } = useDisclosure()
  const { isOpen: isImageOpen, onOpen: onImageOpen, onClose: onImageClose } = useDisclosure()
  const borderColor = 'var(--border-color)'
  const authorVariants = new Set((siteOwner.name.authorVariants as string[]) ?? [])

  return (
    <Box p={[4, 5, 6]} bg="var(--card-bg)" borderRadius="md" border="1px solid" borderColor={borderColor} transition="all 0.2s" _hover={{ borderColor: 'cyan.400' }}>
      <Flex direction={["column", "column", "row"]} gap={[4, 4, 6]} align="stretch">
        {pub.featuredImage && (
          <Box flexShrink={0} w={["full", "full", "300px"]} minH={["200px", "220px", "auto"]}
            role="button" tabIndex={0} onClick={onImageOpen}
            onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onImageOpen() } }}
            cursor="zoom-in" overflow="hidden" borderRadius="sm"
          >
            <Image src={pub.featuredImage} alt={pub.title} w="full" h="full" objectFit="contain" bg="var(--header-bg)" p={1} transition="transform 0.3s" _hover={{ transform: 'scale(1.03)' }} />
          </Box>
        )}
        <VStack align="start" spacing={2.5} flex={1} justify="center">
          <HStack spacing={2} flexWrap="wrap" align="center">
            <Box h="2px" w="16px" bg="cyan.400" borderRadius="full" />
            <Text fontSize="xs" fontFamily="mono" color="cyan.400" fontWeight="semibold" letterSpacing="wide" textTransform="uppercase">
              {pub.venueType === 'preprint' ? pub.venue : pub.venue.includes(String(pub.year)) ? pub.venue : `${pub.venue} ${pub.year}`}
            </Text>
          </HStack>
          {(pub.links.projectPage || pub.links.arxiv || pub.links.paper) ? (
                    <Link href={pub.links.projectPage || pub.links.arxiv || pub.links.paper} isExternal _hover={{ textDecoration: 'underline' }}>
                      <Heading size="sm" lineHeight="tall" fontWeight="semibold" color={'var(--heading-color)'}>{pub.title}</Heading>
                    </Link>
                  ) : (
                    <Heading size="sm" lineHeight="tall" fontWeight="semibold" color={'var(--heading-color)'}>{pub.title}</Heading>
                  )}
          <VStack align="start" spacing={1.5} w="full">
            <Text fontSize="xs" color={'var(--secondary-text)'} lineHeight="base" noOfLines={2}>
              {pub.authors.map((author: string, idx: number) => {
                const cleanAuthor = author.replace('*', '')
                const isOwner = authorVariants.has(cleanAuthor)
                const isCoFirst = author.includes('*') || pub.coFirstAuthors?.includes(cleanAuthor)
                return (
                  <Text
                    as="span"
                    key={idx}
                    fontWeight={isOwner ? 'bold' : 'normal'}
                  >
                    {cleanAuthor}{isCoFirst && <Text as="sup" fontSize="2xs" color="cyan.400">*</Text>}{idx < pub.authors.length - 1 && ', '}
                  </Text>
                )
              })}
            </Text>
            {pub.coFirstAuthors && pub.coFirstAuthors.length > 0 && (
              <Text fontSize="2xs" color="cyan.400" fontFamily="mono">
                (* co-first{pub.coFirstNote ? `, ${pub.coFirstNote}` : ''})
              </Text>
            )}
          </VStack>
          <Box w="full" h="1px" bg={'var(--divider-color)'} />
          <HStack spacing={1.5} flexWrap="wrap">
            {pub.abstract && (
              <HStack as="button" spacing={1.5} px={2.5} py={1} borderRadius="sm" border="1px solid"
                borderColor={isAbstractOpen ? useColorModeValue('cyan.300', 'cyan.600') : borderColor}
                color={isAbstractOpen ? 'cyan.400' : 'var(--secondary-text)'}
                fontSize="xs" fontFamily="mono" transition="all 0.15s" _hover={{ borderColor: 'cyan.400', color: 'cyan.400' }}
                onClick={onToggleAbstract}
              >
                <DynamicIcon name="FaChevronRight" boxSize={2.5} style={{ transform: isAbstractOpen ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s' }} />
                <Text>{t('about.abstract')}</Text>
              </HStack>
            )}
            {pub.links.projectPage && (
              <Link href={pub.links.projectPage} isExternal _hover={{ textDecoration: 'none' }}>
                <HStack spacing={1.5} px={2.5} py={1} borderRadius="sm" border="1px solid" borderColor={borderColor}
                  color={'var(--secondary-text)'} fontSize="xs" fontFamily="mono" transition="all 0.15s" _hover={{ borderColor: 'cyan.400', color: 'cyan.400' }}>
                  <DynamicIcon name="FaGlobe" boxSize={2.5} />
                  <Text>Project</Text>
                </HStack>
              </Link>
            )}
            {pub.links.code && (
              <Link href={pub.links.code} isExternal _hover={{ textDecoration: 'none' }}>
                <HStack spacing={1.5} px={2.5} py={1} borderRadius="sm" border="1px solid" borderColor={borderColor}
                  color={'var(--secondary-text)'} fontSize="xs" fontFamily="mono" transition="all 0.15s" _hover={{ borderColor: 'cyan.400', color: 'cyan.400' }}>
                  <DynamicIcon name="FaGithub" boxSize={2.5} />
                  <Text>Code</Text>
                </HStack>
              </Link>
            )}
          </HStack>
        </VStack>
      </Flex>
      {pub.abstract && (
        <Collapse in={isAbstractOpen} animateOpacity>
          <Box mt={4} p={4} bg="var(--header-bg)" borderRadius="md" borderLeft="2px solid" borderLeftColor="cyan.400">
            <Text fontSize={["xs", "sm"]} lineHeight="tall" color={'var(--secondary-text)'}>{pub.abstract}</Text>
            {pub.keywords && (
              <HStack mt={3} spacing={1.5} flexWrap="wrap">
                {pub.keywords.map((keyword: string) => (
                  <Text key={keyword} fontSize="2xs" fontFamily="mono" color={'var(--secondary-text)'} px={1.5} py={0.5} bg="var(--hover-color)" borderRadius="sm">{keyword}</Text>
                ))}
              </HStack>
            )}
          </Box>
        </Collapse>
      )}
      <Modal isOpen={isImageOpen} onClose={onImageClose} size="4xl" isCentered>
        <ModalOverlay />
        <ModalContent bg="transparent" boxShadow="none">
          <ModalCloseButton color={'var(--text-color)'} />
          <ModalBody p={0} display="flex" alignItems="center" justifyContent="center">
            <Image src={pub.featuredImage} alt={`${pub.title} large preview`} maxH="80vh" maxW="90vw" objectFit="contain" borderRadius="lg" bg="var(--card-bg)" p={4} />
          </ModalBody>
        </ModalContent>
      </Modal>
    </Box>
  )
}

const SelectedPublicationsSection: React.FC = () => {
  const { t } = useTranslation()
  const { publications } = useLocalizedData()

  const selectedPubs = useMemo(
    () => publications
      .filter((pub) => selectedPublicationIds.has(pub.id))
      .sort((a, b) => (
        (selectedPublicationOrder.get(a.id) ?? Number.MAX_SAFE_INTEGER)
        - (selectedPublicationOrder.get(b.id) ?? Number.MAX_SAFE_INTEGER)
      )),
    [publications]
  )

  if (selectedPubs.length === 0) return null

  return (
    <Box w="full">
      <Container maxW={["full", "full", "7xl"]} px={[2, 4, 8]}>
        <Flex align="center" gap={3} mb={[3, 4]}>
          <Box h="2px" w="20px" bg="cyan.400" borderRadius="full" flexShrink={0} />
          <Heading size="md" fontWeight="semibold">{t('about.selectedPublications')}</Heading>
          <Box flex="1" h="1px" bg="var(--border-color)" />
        </Flex>
        <VStack spacing={[4, 5, 6]} align="stretch">
          {selectedPubs.map((pub) => (
            <PublicationCard key={pub.id} pub={pub} />
          ))}
          <Box textAlign="center" pt={2}>
            <Link as={RouterLink} to="/publications" _hover={{ textDecoration: 'none' }}>
              <HStack spacing={2} justify="center" color={'var(--secondary-text)'} fontSize="sm" fontFamily="mono" transition="all 0.15s" _hover={{ color: 'cyan.400' }}>
                <Text>{t('about.viewAllPublications')}</Text>
                <Text>→</Text>
              </HStack>
            </Link>
          </Box>
        </VStack>
      </Container>
    </Box>
  )
}

export default SelectedPublicationsSection
