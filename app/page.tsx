import { ClassicsScene } from "@/components/classics-scene";

// This page is the same for everyone, so it is made once, during the build. With
// this line the build fails when something here needs the server at every visit.
export const ensureStatic = "navigation";

export default function Home() {
  return (
    <main>
      <ClassicsScene />
    </main>
  );
}
