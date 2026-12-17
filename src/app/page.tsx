// Home page. For now it confirms the app is running; the course catalogue replaces it later.
import Image from "next/image";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <Image src="/icon-192.png" alt="" width={72} height={72} priority />
        <h1>lesson-hub</h1>
        <p>Your own video courses, self-hosted.</p>
        <p className={styles.note}>
          The app is running. Sign-in and courses are being built next.
        </p>
      </div>
    </main>
  );
}
