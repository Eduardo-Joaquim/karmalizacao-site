export const aqwaTechniqueTypes = {
  "aqwa-ruina": {
    label: "Derrubada",
    accent: "#e4a276",
    drawing:
      "M48 22v30m-13-9 13 13 13-13M37 28l11 11 11-11M24 64h13l11-6 11 6h13M27 72h42M34 59l-6-5m34 5 6-5",
  },
  "aqwa-cerco": {
    label: "Contenção",
    accent: "#b4cfad",
    drawing:
      "M43 28h-3a13 13 0 0 0-13 13v14a13 13 0 0 0 13 13h3m10-40h3a13 13 0 0 1 13 13v14a13 13 0 0 1-13 13h-3M34 48h28m-24 0 8-8m-8 8 8 8m12-8-8-8m8 8-8 8M48 22v8m0 36v8",
  },
  "aqwa-cisma": {
    label: "Quebra de guarda",
    accent: "#f0bf76",
    drawing:
      "M43 24 26 32v17c0 9 5 16 16 22m13-46 15 7v17c0 10-7 18-18 24M53 21 41 43l13 5-12 25M32 39v9c0 5 2 9 6 13m25-23v11c0 5-2 8-6 12",
  },
  "aqwa-rechaco": {
    label: "Contra-ataque",
    accent: "#a8c9d6",
    drawing:
      "M27 35h31a12 12 0 0 1 0 24H28m9-10L24 59l13 10m12-40 9 6-9 6M70 49h7M62 29l4-5M62 65l4 5",
  },
  "aqwa-lastro": {
    label: "Controle de área",
    accent: "#d4b58a",
    drawing:
      "M48 25v19m-7-7 7 7 7-7m-7 12 12 7-12 7-12-7 12-7Zm-17 5-8 5 25 15 25-15-8-5M31 67l-6 5m40-5 6 5M31 42l-6 4m40-4 6 4",
  },
  "aqwa-quebranto": {
    label: "Debilitação",
    accent: "#dba6a1",
    drawing:
      "M31 26l12 12-7 4-12-10zm1 22c0 6 5 11 11 11m2-23h6m-5 23h6m-6-6 6-12 7 7-7 5m9 2 12 9-6 7-13-11M28 44l-4 4m41 3h8m-12-9 4-5",
  },
  "aqwa-interdito": {
    label: "Supressão de reações",
    accent: "#c6b2da",
    drawing:
      "M48 27a21 21 0 1 0 0 42 21 21 0 0 0 0-42Zm-14 35 28-28m-26 9c3-4 7-7 12-7m0 24c5 0 10-3 12-7M48 20v7m0 42v7M20 48h7m42 0h7",
  },
  "aqwa-ananke": {
    label: "Assinatura",
    accent: "#f3cf87",
    drawing:
      "M48 20l7 17 18 4-14 12 2 19-13-10-13 10 2-19-14-12 18-4 7-17Zm0 20 8 8-8 8-8-8 8-8Zm0-17v8m-22 9 8 2m28 0 8-2M48 67v9",
  },
};

export function AqwaOrnament({ drawing }: { drawing: string }) {
  return (
    <svg
      className="aqwa-technique-ornament"
      viewBox="0 0 96 96"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
    >
      <circle
        cx="48"
        cy="48"
        r="46"
        strokeOpacity=".24"
        strokeDasharray="1 5"
      />
      <path
        d="M31 8h34l23 23v34L65 88H31L8 65V31zM30 15h36l15 15v36L66 81H30L15 66V30z"
        strokeOpacity=".4"
      />
      <path
        d="M48 4l4 4-4 4-4-4zm0 80 4 4-4 4-4-4zM4 48l4-4 4 4-4 4zm80 0 4-4 4 4-4 4z"
        fill="currentColor"
        stroke="none"
      />
      <path
        d={drawing}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AqwaPathOrnament() {
  return (
    <svg
      className="aqwa-path-ornament"
      viewBox="0 0 240 144"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        d="M120 5 227 72 120 139 13 72Z M120 14 213 72 120 130 27 72Z"
        strokeOpacity=".46"
      />
      <ellipse
        cx="120"
        cy="72"
        rx="102"
        ry="46"
        strokeDasharray="1 5"
        strokeOpacity=".5"
      />
      <path
        d="M43 54c13-16 29-24 44-28m-40 57c9 16 23 25 40 32m110-61c-13-16-29-24-44-28m40 57c-9 16-23 25-40 32M55 64c5-16 14-24 26-28m-26 45c5 16 14 24 26 28m104-45c-5-16-14-24-26-28m26 45c-5 16-14 24-26 28"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity=".64"
      />
      <path
        d="M63 61q20-21 41-12l16 12 16-12q21-9 41 12m-108 3 40 9-13 10-16-4Zm102 0-40 9 13 10 16-4ZM120 72l6 19-6 9-6-9Zm-6-35 6-11 6 11-6 9Zm1 76 5-7 5 7-5 7Z"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M88 69l8 2v8l-8-3Zm64 0-8 2v8l8-3ZM17 72l-4 4-4-4 4-4Zm214 0-4 4-4-4 4-4ZM120 1l4 4-4 4-4-4Zm0 134 4 4-4 4-4-4Z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}
