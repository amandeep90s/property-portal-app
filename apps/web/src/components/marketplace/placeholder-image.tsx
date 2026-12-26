import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

export function MarketplacePlaceholderImage({
  kind,
  className,
}: {
  kind: "property" | "goods" | "service";
  className?: string;
}) {
  const t = useTranslations("MarketplaceImages");
  return (
    <figure className={cn("relative isolate overflow-hidden bg-secondary", className)} aria-label={t(`${kind}Artwork`)}>
      <svg
        viewBox="0 0 640 440"
        fill="none"
        className="absolute inset-0 size-full"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M0 0h640v440H0z" className="fill-secondary" />
        <circle cx="488" cy="106" r="118" className="fill-primary/5" />
        <circle cx="488" cy="106" r="80" className="stroke-primary/10" />
        <path d="M0 349c125-44 193-36 302-7 130 34 210-40 338-17v115H0z" className="fill-primary/10" />
        {kind === "property" ? <PropertyArtwork /> : kind === "goods" ? <GoodsArtwork /> : <ServiceArtwork />}
      </svg>
      <figcaption className="absolute bottom-3 left-3 right-3 flex">
        <span className="max-w-full rounded-md border border-border bg-card/95 px-2.5 py-1 text-xs leading-5 text-card-foreground">
          {t("label")}
        </span>
      </figcaption>
    </figure>
  );
}

function PropertyArtwork() {
  return (
    <>
      <ellipse cx="330" cy="365" rx="238" ry="25" className="fill-primary/10" />
      <path d="m161 167 74-44 303 38-70 39z" className="fill-card" />
      <path d="m468 200 70-39v183l-70 24z" className="fill-primary/20" />
      <path d="M145 178h323v177H145z" className="fill-card" />
      <path d="M184 111h222v150H184z" className="fill-background" />
      <path d="m406 111 52 24v126h-52z" className="fill-primary/15" />
      <path d="M173 102h244v15H173zM135 173h344v15H135z" className="fill-primary/60" />
      <path d="M207 134h172v86H207z" className="fill-primary/80" />
      <path d="M216 143h72v68h-72zM298 143h72v68h-72z" className="fill-secondary/30" />
      <path d="m219 145 38 1-38 50zM301 145h38l-38 50z" className="fill-primary-foreground/15" />
      <path d="M181 257h91v98h-91z" className="fill-primary/80" />
      <path d="M191 266h71v89h-71z" className="fill-primary/20" />
      <path d="M302 256h132v72H302z" className="fill-primary/70" />
      <path d="M311 265h51v54h-51zM372 265h53v54h-53z" className="fill-secondary/40" />
      <path d="M144 351h327v12H144zM127 363h361v12H127z" className="fill-border" />
      <path d="M161 232h294v8H161z" className="fill-primary/35" />
      <path
        d="M172 222v22m29-22v22m29-22v22m29-22v22m29-22v22m29-22v22m29-22v22m29-22v22m29-22v22m29-22v22"
        className="stroke-primary/30"
        strokeWidth="3"
      />
      <path d="M94 287v75" className="stroke-primary/50" strokeWidth="8" />
      <ellipse cx="94" cy="237" rx="45" ry="67" className="fill-primary/35" />
      <ellipse cx="80" cy="227" rx="27" ry="49" className="fill-primary/20" />
      <path d="m513 327 7 37h30l8-37z" className="fill-primary/50" />
      <path
        d="M535 332c-36-17-40-47-20-42 12 3 19 23 20 42Zm0 0c-2-45 21-70 30-50 7 16-9 37-30 50Z"
        className="fill-primary/65"
      />
      <path d="M493 206h15v95h-15z" className="fill-primary/10" />
      <path d="M150 386h345" className="stroke-primary/20" strokeWidth="2" />
    </>
  );
}

function GoodsArtwork() {
  return (
    <>
      <ellipse cx="313" cy="355" rx="244" ry="39" className="fill-card/80" />
      <ellipse cx="312" cy="355" rx="201" ry="22" className="stroke-primary/15" strokeWidth="2" />
      <path d="M151 203c0-23 15-38 37-38h204c22 0 37 15 37 38v91H151z" className="fill-primary/45" />
      <rect x="163" y="185" width="116" height="100" rx="19" className="fill-primary/25" />
      <rect x="285" y="185" width="131" height="100" rx="19" className="fill-primary/35" />
      <path d="M144 267h294v63H144z" className="fill-primary/70" />
      <rect x="127" y="247" width="44" height="84" rx="15" className="fill-primary/65" />
      <rect x="411" y="247" width="44" height="84" rx="15" className="fill-primary/80" />
      <rect x="172" y="264" width="116" height="28" rx="11" className="fill-primary/40" />
      <rect x="291" y="264" width="119" height="28" rx="11" className="fill-primary/50" />
      <path d="M151 330v22m279-22v22" className="stroke-primary/75" strokeWidth="8" />
      <rect x="190" y="204" width="54" height="49" rx="9" transform="rotate(-12 190 204)" className="fill-secondary" />
      <path d="m368 198 30 18-21 35-30-18z" className="fill-card/70" />
      <path d="M502 157v184m-28 1h55" className="stroke-primary/70" strokeWidth="6" strokeLinecap="round" />
      <path d="m471 105-22 60h105l-23-60z" className="fill-card" />
      <path d="m478 112-15 44h39v-44z" className="fill-primary/10" />
      <path d="M72 302h40l-6 44H79z" className="fill-primary/40" />
      <path
        d="M91 309c-36-31-31-63-12-47 8 7 13 24 12 47Zm2-1c2-53 34-67 29-37-2 14-14 28-29 37Z"
        className="fill-primary/65"
      />
      <rect x="175" y="72" width="116" height="66" rx="2" className="fill-card" />
      <path d="m190 121 29-32 19 21 18-15 20 26z" className="fill-primary/20" />
      <circle cx="266" cy="87" r="6" className="fill-primary/40" />
    </>
  );
}

function ServiceArtwork() {
  return (
    <>
      <ellipse cx="320" cy="359" rx="225" ry="27" className="fill-primary/10" />
      <rect x="177" y="79" width="285" height="152" rx="9" className="fill-card" />
      <path
        d="M197 101h244M197 126h244M197 151h244M197 176h244M197 201h244"
        className="stroke-primary/10"
        strokeWidth="3"
        strokeDasharray="3 14"
      />
      <path d="M221 119v54m-15-54h30" className="stroke-primary/70" strokeWidth="13" strokeLinecap="round" />
      <path d="m295 116 25 42m-11-49-25 14" className="stroke-primary/55" strokeWidth="13" strokeLinecap="round" />
      <path d="M383 105v47m-11 0h22v28h-22z" className="stroke-primary/60" strokeWidth="8" strokeLinejoin="round" />
      <rect x="131" y="265" width="382" height="20" rx="5" className="fill-primary/70" />
      <path d="M154 285h17v73h-17zM475 285h17v73h-17z" className="fill-primary/50" />
      <path d="M182 285h273v60H182z" className="fill-primary/20" />
      <path d="M182 315h273M317 285v60" className="stroke-primary/20" strokeWidth="3" />
      <path
        d="M239 299h23m101 0h23m-147 30h23m101 0h23"
        className="stroke-primary/60"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <rect x="234" y="221" width="130" height="44" rx="5" className="fill-primary/65" />
      <path d="M274 221v-16h49v16M234 241h130" className="stroke-primary/80" strokeWidth="7" strokeLinejoin="round" />
      <rect x="291" y="235" width="17" height="14" rx="2" className="fill-card" />
      <path d="M398 236h38v29h-38z" className="fill-card" />
      <path d="M406 236v-25m11 25v-31m11 31v-22" className="stroke-primary/50" strokeWidth="5" strokeLinecap="round" />
      <path d="M110 358h420" className="stroke-primary/20" strokeWidth="2" />
    </>
  );
}
