import type { Book } from "@/lib/books";

type Classic = Pick<Book, "id" | "title" | "authors" | "year" | "pages" | "genres"> & {
  cover: string;
};

// The books on the homepage, in order. The ids, covers and page counts are from
// Hardcover. The covers are from Penguin, except the famous blue one of The Great
// Gatsby. On wide screens the books take turns on the left and the right, so keep
// an even number.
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
    pages: 541,
    genres: ["Classics"],
    cover:
      "https://assets.hardcover.app/edition/27665794/e1cee359-68d9-4580-92ed-4000a4eb9f92.jpg",
  },
  {
    id: "748391",
    title: "Don Quixote",
    authors: ["Miguel de Cervantes"],
    year: "1605",
    pages: 1056,
    genres: ["Classics"],
    cover:
      "https://assets.hardcover.app/edition/11175541/fc91ebe0-fd97-4b18-a4d7-b3fc69a343de.jpg",
  },
  {
    id: "1973931",
    title: "War and Peace",
    authors: ["Leo Tolstoy"],
    year: "1869",
    pages: 1440,
    genres: ["Classics", "Historical Fiction", "Literary Fiction"],
    cover:
      "https://assets.hardcover.app/edition/26602243/7d12116ab836cfd0c807a1027f55f552831f7774.jpeg",
  },
  {
    id: "71168",
    title: "Emma",
    authors: ["Jane Austen"],
    year: "1815",
    pages: 512,
    genres: ["Classics", "Romance", "Historical Fiction"],
    cover:
      "https://assets.hardcover.app/edition/14518933/7b42d281-fcaa-48c2-9370-0a82b9b0d57d.jpg",
  },
  {
    id: "377193",
    title: "The Great Gatsby",
    authors: ["F. Scott Fitzgerald"],
    year: "1925",
    pages: 208,
    genres: ["Classics", "Literary Fiction", "Romance"],
    cover:
      "https://assets.hardcover.app/edition/30404398/41ebc8e2cf0d783e0a4ac9c8f721ca14d3f4c3a3.jpeg",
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
    id: "386180",
    title: "Jane Eyre",
    authors: ["Charlotte Brontë"],
    year: "1847",
    pages: 578,
    genres: ["Classics", "Romance", "Young Adult Fiction"],
    cover:
      "https://assets.hardcover.app/editions/19926901/6245831594608033-59701670.jpg",
  },
  {
    id: "252646",
    title: "Persuasion",
    authors: ["Jane Austen"],
    year: "1817",
    pages: 289,
    genres: ["Classics", "Romance"],
    cover:
      "https://assets.hardcover.app/edition/17833242/9a0ca206fd941fdf453f3422c61cfe32a8564e30.jpeg",
  },
  {
    id: "428716",
    title: "The Iliad",
    authors: ["Homer"],
    year: "8th century BC",
    pages: 705,
    genres: ["Classics", "Mythology"],
    cover:
      "https://assets.hardcover.app/edition/4128133/a4a63ba16bd1f8a082295fa44c33b07a7774946d.jpeg",
  },
  {
    id: "376783",
    title: "Anna Karenina",
    authors: ["Leo Tolstoy"],
    year: "1878",
    pages: 818,
    genres: ["Classics", "Literary Fiction", "Historical Fiction"],
    cover:
      "https://assets.hardcover.app/book/376783/a61250d9-afc9-4c0b-b1dd-5a175ffe2fc6.jpeg",
  },
  {
    id: "56717",
    title: "Sense and Sensibility",
    authors: ["Jane Austen"],
    year: "1811",
    pages: 454,
    genres: ["Classics", "Romance", "Historical Fiction"],
    cover:
      "https://assets.hardcover.app/edition/30537314/018126ddee23d4a39aeb38a025fc1ae457453c29.jpeg",
  },
  {
    id: "209345",
    title: "Northanger Abbey",
    authors: ["Jane Austen"],
    year: "1817",
    pages: 321,
    genres: ["Classics"],
    cover:
      "https://assets.hardcover.app/edition/12509511/a1071731f8c5c7f3de0bf39cbfe32c6c6509aa30.jpeg",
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
