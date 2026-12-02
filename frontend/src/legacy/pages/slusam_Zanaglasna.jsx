"use client";

import Image from "next/image";

export default function ZanaglasnaPage({ quizCta }) {
  return (
    <main className="bodyslusam">

      <div className="naslovna">
        <div className="content-container duzina">
          
          <h1 className="glavni-naslov">Naglasci i zanaglasna dužina</h1>

          <div className="slika-duzina">
            <Image
              src="/assets/images/zanaglasna.png"
              alt="Naslovna slika stranice naglasci i zanaglasna dužina"
              width={1000}
              height={800}
              priority
            />
          </div>

        </div>
      </div>

      <div className="duzina-intro u-izradi">
        <h2>U izradi</h2>
        <p>
          Ova stranica je trenutno u izradi. Vraćamo se uskoro s novim sadržajem!
        </p>
      </div>

      {quizCta}
    </main>
  );
}