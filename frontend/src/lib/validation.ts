import z from "zod";

export const validateData = <TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  data: unknown,
) => {
  const result = schema.safeParse(data);
  if (!result.success) {
    return {
      success: false,
      errors: z.flattenError(result.error),
    };
  }
  return {
    success: true,
    data: result.data,
  };
};

export type FieldErrors = Record<string, string>;

/** Convert a Zod error into the first message per field. */
export const toFieldErrors = (error: z.ZodError): FieldErrors => {
  const result: FieldErrors = {};

  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !result[field]) {
      result[field] = issue.message;
    }
  }

  return result;
};
