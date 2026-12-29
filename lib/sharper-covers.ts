/**
 * Covers to use instead of the default one on Hardcover, by the book's Hardcover
 * id. Most are larger copies of exactly the same picture. The ones at the end are
 * from another edition, because the default didn't work well.
 */
export const SHARPER_COVERS: Record<string, string> = {
  // A Wizard of Earthsea
  "427401":
    "https://assets.hardcover.app/editions/30581234/4706609147774756.jpg",
  // All Systems Red
  "427971":
    "https://assets.hardcover.app/editions/31199295/998993849689516.jpg",
  // Anne of Green Gables
  "562076":
    "https://assets.hardcover.app/edition/3725901/2578ff5f-6f80-4665-a48d-dfcba2e3f36f.jpg",
  // Ariadne
  "427734":
    "https://assets.hardcover.app/edition/30448805/f3514f01-875b-41a6-ac29-60ee8083a10d.jpg",
  // Foundation
  "188628":
    "https://assets.hardcover.app/edition/15198128/a07b8584-b7cd-4873-a08d-cf28aa56820f.jpg",
  // Norse Mythology
  "385427":
    "https://assets.hardcover.app/edition/3982458/473cf3d8-2938-4c5e-8455-3ab4740daf63.jpg",
  // The Count of Monte Cristo
  "473869":
    "https://assets.hardcover.app/external_data/4048364/256e623e2bd120ab3de48208a59c0a0b58ea97f2.jpeg",
  // The Left Hand of Darkness
  "377842":
    "https://assets.hardcover.app/edition/30448268/024cf1a8-ec57-4b69-a96d-ecaa124e88f7.jpg",
  // The Picture of Dorian Gray
  "436692":
    "https://assets.hardcover.app/edition/31911557/6e0e7989-20c2-4aec-bcfd-5639451ce779.jpg",

  // Blood Meridian: the default is a file of 8 MB
  "1363747":
    "https://assets.hardcover.app/editions/4436019/9043765011901696-bloodmeridian.jpg",
  // Childhood, Boyhood, and Youth: the default is only 128px wide
  "724260":
    "https://assets.hardcover.app/edition/17691835/7721fd41d1e89a9ff95b2215a7a8ab4ce00d0631.jpeg",
  // Crime and Punishment: the default is only 169px wide
  "469783":
    "https://assets.hardcover.app/external_data/4181127/c5f35698e9e98606e8464f0c0e2d9d55d1f9dcb5.jpeg",
  // The Idiot: the default is only 128px wide
  "7490":
    "https://assets.hardcover.app/external_data/3360141/0ec16c44dd12c446d63c970560b81c1de26c3cdf.jpeg",
  // The Kreutzer Sonata: the default is a German edition
  "431715":
    "https://assets.hardcover.app/external_data/3783931/a2466f646608110a0123ec6ab03cce47a341b5a1.jpeg",
  // Poor Folk: the default is only 128px wide
  "447477":
    "https://assets.hardcover.app/edition/681189/fdec670a76dd34f970dacb41898f8e2e28d42780.jpeg",
};
