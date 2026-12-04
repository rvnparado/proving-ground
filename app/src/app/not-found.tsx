import Link from "next/link";
import { TESTIDS } from "@/lib/testids";

export default function NotFound() {
  return (
    <section className="placeholder" aria-labelledby="not-found-title">
      <h1 id="not-found-title">Page not found</h1>
      <p>This address does not exist on the practice site. Modules 4 to 10 are not published yet.</p>
      <p>
        <Link href="/" className="button-secondary" data-testid={TESTIDS.learn.notFoundHome}>
          Go to the home page
        </Link>
      </p>
    </section>
  );
}
