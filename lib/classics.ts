import type { Book } from "@/lib/books";

type Classic = Pick<Book, "id" | "title" | "authors" | "year" | "pages" | "genres"> & {
  cover: string;
};

// The books on the homepage, in order. The ids, covers
// and page counts are from Hardcover.
export const CLASSICS: Classic[] = [
  {
    id: "379647",
    title: "Pride and Prejudice",
    authors: ["Jane Austen"],
    year: "1813",
    pages: 400,
    genres: ["Classics", "Romance", "Historical Fiction"],
    cover:
      "https://assets.hardcover.app/edition/16887026/056490b5-c085-4328-b2e0-f2106681b460.jpg",
  },
  {
    id: "377036",
    title: "The Odyssey",
    authors: ["Homer"],
    year: "8th century BC",
    pages: 300,
    genres: ["Classics"],
    cover:
      "https://assets.hardcover.app/edition/6114921/6cf9eff4-26ad-4dba-9aee-99ccd22ed73f.jpg",
  },
  {
    id: "318294",
    title: "The Prophet",
    authors: ["Kahlil Gibran"],
    year: "1923",
    pages: 240,
    genres: ["Philosophy", "Poetry", "Mysticism"],
    cover:
      "https://assets.hardcover.app/external_data/4176007/6943a366d4865d6880a4b5970777cfac0caec946.jpeg",
  },
  {
    id: "428657",
    title: "Dracula",
    authors: ["Bram Stoker"],
    year: "1897",
    pages: 408,
    genres: ["Horror"],
    cover:
      "https://assets.hardcover.app/edition/32347806/7c660df9-8073-4138-9664-b6adb8f4ad98.jpg",
  },
  {
    id: "1973931",
    title: "War and Peace",
    authors: ["Leo Tolstoy"],
    year: "1869",
    pages: 1273,
    genres: ["Classics", "Historical Fiction", "Literary Fiction"],
    cover:
      "https://assets.hardcover.app/external_data/47702565/54136f544a08e4514b6d24b63a4773fe5c04e771.jpeg",
  },
  {
    id: "432366",
    title: "The Arabian Nights",
    authors: ["Anonymous"],
    pages: 436,
    genres: ["Classics", "Adventure", "Fantasy"],
    cover:
      "https://assets.hardcover.app/edition/25721039/084ea7b29bfd974ba84f7c5eaf2093a3b3f3de52.jpeg",
  },
  {
    id: "1788666",
    title: "Moby Dick",
    authors: ["Herman Melville"],
    year: "1851",
    pages: 549,
    genres: ["Classics", "Adventure", "Literary Fiction"],
    cover:
      "https://assets.hardcover.app/edition/32295172/c9f8766e-8705-4057-884b-8331ebe1bd3b.jpg",
  },
  {
    id: "374551",
    title: "Little Women",
    authors: ["Louisa May Alcott"],
    year: "1868",
    pages: 818,
    genres: ["Classics", "Juvenile Fiction", "Family"],
    cover:
      "https://assets.hardcover.app/edition/26091088/6c8ca035efb9e9dbed40a7f45c64aaa924c2b578.jpeg",
  },
  {
    id: "377193",
    title: "The Great Gatsby",
    authors: ["F. Scott Fitzgerald"],
    year: "1925",
    pages: 180,
    genres: ["Classics", "Literary Fiction", "Romance"],
    cover:
      "https://assets.hardcover.app/edition/20216419/2a81c52c-7cf2-4477-9bfc-726d0c69f43e.jpg",
  },
  {
    id: "30606",
    title: "The Divine Comedy",
    authors: ["Dante Alighieri"],
    year: "1321",
    pages: 798,
    genres: ["Poetry", "Classics", "History"],
    cover:
      "https://assets.hardcover.app/edition/13043033/2aa47f6a47cb028dd5fafac0f5b8ffd81dd01d79.jpeg",
  },
  {
    id: "374377",
    title: "Alice's Adventures in Wonderland",
    authors: ["Lewis Carroll"],
    year: "1865",
    pages: 106,
    genres: ["Children's Literature", "Classics"],
    cover:
      "https://assets.hardcover.app/edition/32806710/fe0c3d9c2e0abadb4c34221a5eec4f342a184e0d.jpeg",
  },
  {
    id: "69861",
    title: "Palace Walk",
    authors: ["Naguib Mahfouz"],
    year: "1956",
    pages: 508,
    genres: ["Classics", "History", "Historical Fiction"],
    cover:
      "https://assets.hardcover.app/external_data/3507398/d5514e84a8e722fcdc154cf5de154cfa10db2b8e.jpeg",
  },
  {
    id: "382607",
    title: "Treasure Island",
    authors: ["Robert Louis Stevenson"],
    year: "1883",
    pages: 352,
    genres: ["Adventure", "Classics", "Young Adult"],
    cover:
      "https://assets.hardcover.app/edition/14503652/b6355bd8-dc95-40bd-8da7-15fd2d3de1de.jpg",
  },
  {
    id: "428716",
    title: "The Iliad",
    authors: ["Homer"],
    year: "8th century BC",
    pages: 267,
    genres: ["Classics", "Mythology"],
    cover:
      "https://assets.hardcover.app/editions/30427811/9420789400127984.jpg",
  },
  {
    id: "386401",
    title: "Wuthering Heights",
    authors: ["Emily Brontë"],
    year: "1847",
    pages: 432,
    genres: ["Classics", "Romance", "Literary Fiction"],
    cover:
      "https://assets.hardcover.app/external_data/4267399/1b604fb711d4277282628e58e599a5fc3425cf77.jpeg",
  },
  {
    id: "386180",
    title: "Jane Eyre",
    authors: ["Charlotte Brontë"],
    year: "1847",
    pages: 555,
    genres: ["Classics", "Romance", "Young Adult Fiction"],
    cover:
      "https://assets.hardcover.app/external_data/41549656/aa8022ec54a9cd5440302f413ed9deb3b401e318.jpeg",
  },
  {
    id: "3125006",
    title: "Crime and Punishment",
    authors: ["Fyodor Dostoevsky"],
    year: "1866",
    pages: 488,
    genres: ["Classics", "Literary Fiction"],
    cover:
      "https://assets.hardcover.app/external_data/4678379/7d936e638f75399d7e5d695a1383f9a884030527.jpeg",
  },
  {
    id: "436692",
    title: "The Picture of Dorian Gray",
    authors: ["Oscar Wilde"],
    year: "1890",
    pages: 305,
    genres: ["Classics", "Gothic", "Horror"],
    cover:
      "https://assets.hardcover.app/edition/31911557/6e0e7989-20c2-4aec-bcfd-5639451ce779.jpg",
  },
  {
    id: "473869",
    title: "The Count of Monte Cristo",
    authors: ["Alexandre Dumas"],
    year: "1846",
    pages: 1276,
    genres: ["Classics", "Historical Fiction", "Adventure"],
    cover:
      "https://assets.hardcover.app/external_data/4048364/256e623e2bd120ab3de48208a59c0a0b58ea97f2.jpeg",
  },
  {
    id: "212258",
    title: "The Brothers Karamazov",
    authors: ["Fyodor Dostoevsky"],
    year: "1879",
    pages: 1013,
    genres: ["Classics", "Romance", "Religion"],
    cover:
      "https://assets.hardcover.app/edition/7304748/719c99853cad843c1883ec4c717b58bda0351e5d.jpeg",
  },
];
