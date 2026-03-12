import { uniqueNamesGenerator, adjectives, animals } from 'unique-names-generator';

export function generateDomainName(): string {
  return uniqueNamesGenerator({
    dictionaries: [adjectives, adjectives, animals],
    separator: '-',
  });
}
