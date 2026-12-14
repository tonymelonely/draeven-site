/** Browser-safe API reference helpers (no node:fs). */

export type ApiType = {
  type?: string;
  name?: string;
  package?: string;
  qualifiedName?: string;
  value?: string | number | boolean | null;
  operator?: string;
  target?: ApiType | number | { packageName?: string; packagePath?: string; qualifiedName?: string };
  elementType?: ApiType;
  types?: ApiType[];
  typeArguments?: ApiType[];
  elements?: ApiType[];
  declaration?: { children?: ApiSymbol[]; signatures?: ApiSymbol["signatures"] };
  elementTypes?: ApiType[];
  checkType?: ApiType;
  extendsType?: ApiType;
  trueType?: ApiType;
  falseType?: ApiType;
  objectType?: ApiType;
  indexType?: ApiType;
  parameter?: string;
  constraint?: ApiType;
  default?: ApiType;
  templateType?: ApiType;
  queryType?: ApiType;
  parameterType?: ApiType;
};

export type ApiPackage = {
  id: string;
  name: string;
  version?: string;
  children: ApiSymbol[];
};

export type ApiSymbol = {
  id: number;
  name: string;
  kind?: number;
  kindString?: string;
  flags?: {
    isReadonly?: boolean;
    isStatic?: boolean;
    isOptional?: boolean;
    isAbstract?: boolean;
    isPrivate?: boolean;
    isProtected?: boolean;
    isExternal?: boolean;
  };
  comment?: {
    summary?: Array<{ kind?: string; text?: string }>;
    blockTags?: Array<{ tag?: string; content?: Array<{ kind?: string; text?: string }> }>;
  };
  children?: ApiSymbol[];
  groups?: Array<{ title: string; children: number[] }>;
  sources?: Array<{ fileName?: string; line?: number; url?: string }>;
  signatures?: Array<{
    id?: number;
    name?: string;
    comment?: ApiSymbol["comment"];
    parameters?: Array<{
      name: string;
      flags?: ApiSymbol["flags"];
      type?: ApiType;
      comment?: ApiSymbol["comment"];
      defaultValue?: string;
    }>;
    type?: ApiType;
    typeParameters?: Array<{
      name: string;
      type?: ApiType;
      default?: ApiType;
      flags?: ApiSymbol["flags"];
    }>;
  }>;
  type?: ApiType;
  typeParameters?: Array<{
    name: string;
    type?: ApiType;
    default?: ApiType;
    flags?: ApiSymbol["flags"];
  }>;
  extendedTypes?: ApiType[];
  implementedTypes?: ApiType[];
  inheritedFrom?: ApiType;
  overwrites?: ApiType;
  getSignature?: ApiSymbol["signatures"];
  setSignature?: ApiSymbol["signatures"];
};

export type MemberSection = {
  title: string;
  members: ApiSymbol[];
};

export const apiPackages = ["core", "discord", "bridge"] as const;

const KIND_LABEL: Record<number, string> = {
  2: "Module",
  4: "Namespace",
  8: "Enum",
  16: "Enum member",
  32: "Variable",
  64: "Function",
  128: "Class",
  256: "Interface",
  512: "Constructor",
  1024: "Property",
  2048: "Method",
  4096: "Call signature",
  8192: "Index signature",
  16384: "Constructor signature",
  32768: "Parameter",
  65536: "Type literal",
  131072: "Type parameter",
  262144: "Accessor",
  524288: "Get signature",
  1048576: "Set signature",
  2097152: "Type alias",
  4194304: "Reference",
};

export function kindLabel(symbol?: ApiSymbol | null): string {
  if (!symbol) return "Package";
  if (symbol.kindString) return symbol.kindString;
  if (typeof symbol.kind === "number" && KIND_LABEL[symbol.kind]) {
    return KIND_LABEL[symbol.kind]!;
  }
  return "Symbol";
}

export function symbolPath(pkgId: string, slug: string[] = []): string {
  const encoded = slug.map((part) => encodeURIComponent(part));
  return encoded.length > 0
    ? `/reference/${pkgId}/${encoded.join("/")}`
    : `/reference/${pkgId}`;
}
