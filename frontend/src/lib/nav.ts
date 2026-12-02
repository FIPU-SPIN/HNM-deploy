export type NavItem = {
  title: string;
  href: string;
  image?: string;
  blurb?: string;
  children?: { title: string; href: string; blurb?: string }[];
};

/** Site navigation – mirrors the structure of the original naglasci.unipu.hr. */
export const NAV: NavItem[] = [
  {
    title: "O projektu",
    href: "/oprojektu",
    image: "/assets/images/oprojektu.jpg",
    blurb: "Tim, ciljevi i rezultati projekta Hrvatski naglasci na mreži.",
    children: [
      { title: "Opis projekta", href: "/oprojektu/oprojektu-opis", blurb: "Kratak opis, ciljevi i suradnici." },
      { title: "Rezultati projekta", href: "/oprojektu/oprojektu-rez", blurb: "Izlaganja i objavljeni radovi." },
      { title: "O mrežnim stranicama i aplikaciji", href: "/oprojektu/oprojektu-ostranici", blurb: "Kome je stranica namijenjena i kako je nastala." },
    ],
  },
  {
    title: "Što sve znam?",
    href: "/stosveznam",
    image: "/assets/images/stosveznam.jpg",
    blurb: "Odredite svoj naglasni sustav i provjerite znanje kvizovima.",
    children: [
      { title: "Govorna riječ", href: "/stosveznam/GovornaRijec", blurb: "Naglasnice, nenaglasnice i pomicanje naglaska." },
      { title: "Inventar", href: "/stosveznam/Inventar", blurb: "Četiri naglaska, dužine i znakovlje." },
      { title: "Distribucijska pravila", href: "/stosveznam/Distribucijska", blurb: "Gdje se u riječi može naći koji naglasak." },
      { title: "Naglasci u paradigmi", href: "/stosveznam/NaglasciUParadigmi", blurb: "Naglasne promjene u sklonidbi i sprezanju." },
    ],
  },
  {
    title: "Slušam",
    href: "/slusam",
    image: "/assets/images/slusam.jpg",
    blurb: "Vježbe percepcije – slušno prepoznavanje naglasaka.",
    children: [
      { title: "Mjesto, ton i trajanje", href: "/slusam/MjestoTonTrajanje" },
      { title: "Naglasci i zanaglasna dužina", href: "/slusam/Zanaglasna" },
      { title: "Naglasci u uporabi", href: "/slusam/NaglasciUporaba" },
    ],
  },
  { title: "Izgovaram", href: "/izgovaram", image: "/assets/images/izgovaram.jpg", blurb: "Vježbe produkcije – izgovor naglasaka." },
  { title: "Sva 4 ponavljam", href: "/sva4ponavljam", image: "/assets/images/ponavljam.jpg", blurb: "Ponavljanje svih četiriju naglasaka." },
  { title: "Glagoli u mreži", href: "/glagoli", image: "/assets/images/glagoli.jpg", blurb: "Ozvučeni repozitorij hrvatskih glagola." },
];

export function findNavTrail(pathname: string) {
  for (const item of NAV) {
    if (item.href === pathname) return [item];
    const child = item.children?.find((c) => c.href === pathname);
    if (child) return [item, child];
  }
  return [];
}

/** Every public page that renders a "Provjeri svoje znanje" quiz box, in menu order. */
export const QUIZ_PAGES: { title: string; href: string }[] = [
  { title: "Početna", href: "/" },
  ...NAV.flatMap((n) => [{ title: n.title, href: n.href }, ...(n.children ?? []).map((c) => ({ title: `${n.title} › ${c.title}`, href: c.href }))]),
];

export function quizPageTitle(href: string | null | undefined) {
  if (!href) return null;
  return QUIZ_PAGES.find((p) => p.href === href)?.title ?? href;
}

/** Select value meaning "not shown on any page" (Radix Select disallows an empty value). */
export const NO_PAGE = "__none__";
