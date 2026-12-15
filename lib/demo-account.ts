/**
 * Demo účty pro zájemce: jedno kliknutí na „Vyzkoušet jako …“ na přihlašovací stránce,
 * nebo ručně demo jméno (např. `petr`, `sběratel Petr` či starší `demo`) a heslo `demo`.
 * Neon Auth chce e-mail a heslo aspoň 8 znaků, proto server (app/api/auth/[...path])
 * přeloží demo jméno na e-mail demo účtu. Skutečné heslo je jen v env `DEMO_PASSWORD`, ne v kódu.
 * Když demo účet ještě neexistuje, server ho při prvním přihlášení sám založí (bez registrace).
 */
export const DEMO_PASSWORD_PUBLIC = "demo";

export type DemoAccount = {
  /** Přihlašovací jméno, které posílá tlačítko „Vyzkoušet jako …“. */
  login: string;
  /** Další jména, která se při ručním přihlášení přeloží na stejný účet. */
  aliases: string[];
  /** Role a jméno pro tlačítko („Vyzkoušet jako sběratel Petr“). */
  label: string;
  /** Jméno uživatele v appce („Ahoj Petr!“). */
  name: string;
  email: string;
  /** Jedna věta: co tahle role v demu uvidí. */
  description: string;
};

/** Appka má jednu roli (sběratel nálezů), proto jeden demo účet. Další role = další položka. */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    login: "petr",
    aliases: ["demo", "sběratel petr", "sberatel petr"],
    label: "sběratel Petr",
    name: "Petr",
    email: "demo@poznavacka-demo.cz",
    description: "Uvidíš sbírku s ukázkovými nálezy ptáků, kytek a hub, můžeš vyfotit a určit nový druh a projít statistiky.",
  },
];

export const DEMO_EMAIL = DEMO_ACCOUNTS[0].email;

const normalize = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();

/** Demo účet podle přihlašovacího jména (bez ohledu na velikost písmen a mezery), jinak undefined. */
export function findDemoAccount(login: string): DemoAccount | undefined {
  const key = normalize(login);
  return DEMO_ACCOUNTS.find((a) => a.login === key || a.aliases.includes(key));
}

/** Je e-mail některého demo účtu? */
export function isDemoEmail(email: string): boolean {
  const key = normalize(email);
  return DEMO_ACCOUNTS.some((a) => a.email === key);
}

/** Demo jméno + heslo `demo` → e-mail a skutečné heslo demo účtu (když je heslo k dispozici), jinak beze změny. */
export function resolveDemoLogin(
  email: string,
  password: string,
  demoPassword: string | undefined,
): { email: string; password: string; account?: DemoAccount } {
  const account = findDemoAccount(email);
  if (demoPassword && account && password === DEMO_PASSWORD_PUBLIC) {
    return { email: account.email, password: demoPassword, account };
  }
  return { email, password };
}
