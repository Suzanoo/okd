import Image from "next/image";
import { SiLinktree } from "react-icons/si";
import { siteConfig } from "@/config/site.config";
import styles from "./home.module.css";

export default function HomePage() {
  return (
    <main className={`home-page ${styles.page}`} lang="en">
      <section className={styles.hero} aria-labelledby="home-title">
        <Image src={siteConfig.hero.image} alt="" fill priority sizes="100vw" className={styles.photograph} />
        <div className={styles.shade} aria-hidden="true" />
        <div className={styles.content}>
          <h1 id="home-title" lang="it" className={styles.title}>
            <span>Quel che sarà,</span><span>sarà</span>
          </h1>
          <Image src="/images/three-wise-monkeys.png"
            alt="Three monkeys covering their mouth, eyes and ears, from left to right."
            width={2160} height={720} sizes="(max-width: 600px) 240px, 340px"
            className={styles.monkeys} />
        </div>
      </section>
      <footer className={styles.footer}>
        <small>© 2026 Muxen Train</small>
        <a href="https://linktr.ee/muxentrain" target="_blank" rel="noopener noreferrer" aria-label="Muxen Train on Linktree (opens in a new tab)">
          <SiLinktree aria-hidden="true" focusable="false" /><span>Muxen Train</span>
        </a>
      </footer>
    </main>
  );
}
