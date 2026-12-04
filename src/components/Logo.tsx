// Logo AnimalCards : le nom en minuscules (Lilita One) et, dans la barre du site, une patte en relief devant lui.
// La patte : trois doigts ovales et un coussinet, en couleur d'accent (--logo-paw), avec un relief décalé plus foncé
// (--logo-relief), comme les boutons du jeu. Sur les boosters et les dos de cartes, le nom s'affiche seul.
// Tout est en em : la taille suit le font-size du parent.

interface LogoProps {
  className?: string;
  /** Affiche la patte devant le nom (barre du site). */
  withPaw?: boolean;
}

const PAD = 'M50 54 C68 54 82 65 82 77 C82 88 70 91 50 91 C30 91 18 88 18 77 C18 65 32 54 50 54Z';

/** La patte du logo (trois doigts et un coussinet), dans un carré de 100 × 100. */
export function PawShape({ fill }: { fill: string }) {
  return (
    <g transform="translate(50 50) scale(.98) translate(-50 -57)" fill={fill}>
      <ellipse cx={21.5} cy={37.5} rx={10} ry={12.6} transform="rotate(-28 21.5 37.5)" />
      <ellipse cx={50} cy={23.5} rx={11} ry={13.6} />
      <ellipse cx={78.5} cy={37.5} rx={10} ry={12.6} transform="rotate(28 78.5 37.5)" />
      <path d={PAD} />
    </g>
  );
}

function Paw({ className = '' }: { className?: string }) {
  return (
    <svg className={`logo-paw ${className}`} viewBox="0 0 100 100" aria-hidden="true">
      <g transform="translate(2.5 3.5)">
        <PawShape fill="var(--logo-relief)" />
      </g>
      <PawShape fill="var(--logo-paw)" />
    </svg>
  );
}

export function Logo({ className = '', withPaw = false }: LogoProps) {
  return (
    <span className={`logo ${withPaw ? 'logo--paw' : ''} ${className}`} role="img" aria-label="AnimalCards">
      {withPaw && <Paw />}
      <span aria-hidden="true">animalcards</span>
    </span>
  );
}

/** La patte seule, pour les petits espaces (barre du site sur très petit écran). */
export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <span className={`logo-mark ${className}`} aria-hidden="true">
      <Paw />
    </span>
  );
}
