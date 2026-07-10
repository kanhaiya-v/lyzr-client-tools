export type ToolSchema<
  T extends Record<string, unknown> = Record<string, unknown>,
> = {
  name: string;
  description: string;
  handler: (args: T) => Promise<void>;
};
