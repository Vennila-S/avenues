export type CounsellorContentKind =
  | "scholarship"
  | "entrance"
  | "career"
  | "college"
  | "overseas"
  | "resource";

export type FieldDef = {
  key: string;
  label: string;
  excelHeader: string;
};

export type ContentRow = {
  id: string;
} & Record<string, string>;
