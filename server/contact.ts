import { z } from "zod";
import { publicProcedure, router } from "./_core/trpc";
import { sendContactInquiryEmail } from "./_core/mailer";

export const contactRouter = router({
  submit: publicProcedure
    .input(
      z.object({
        name: z.string().trim().min(2, "Enter your name").max(100),
        email: z.string().trim().email("Enter a valid email address"),
        topic: z.string().trim().min(1).max(80),
        message: z
          .string()
          .trim()
          .min(5, "Please enter a short message")
          .max(2000),
      })
    )
    .mutation(async ({ input }) => {
      const { delivered } = await sendContactInquiryEmail(input);
      return { success: true as const, delivered };
    }),
});
