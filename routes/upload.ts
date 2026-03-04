import { Router } from "express";
import { PDFDocument } from "pdf-lib";
import nodemailer from "nodemailer";
import { Buffer } from "node:buffer";

const router = Router();

const SMTP_CONFIG = {
  host: Deno.env.get("SMTP_HOST") || "smtp.gmail.com",
  port: Number(Deno.env.get("SMTP_PORT")) || 587,
  secure: false,
  auth: {
    user: Deno.env.get("SMTP_USER") || "",
    pass: Deno.env.get("SMTP_PASS") || "",
  },
};

type PhotoFile = {
  data: string;
  name: string;
  type: string;
}

async function createPDFFromImages(photos: PhotoFile[]): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();

  const pageWidth = 595;
  const pageHeight = 842;
  const margin = 40;
  const maxWidth = pageWidth - margin * 2;
  const maxHeight = pageHeight - margin * 2;

  for (const photo of photos) {
    try {
      const base64Data = photo.data.split(",")[1];
      
      const binaryString = atob(base64Data);
      const imageBytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        imageBytes[i] = binaryString.charCodeAt(i);
      }

      let image;
      if (photo.type.includes("png")) {
        image = await pdfDoc.embedPng(imageBytes);
      } else {
        image = await pdfDoc.embedJpg(imageBytes);
      }

      const { width, height } = image.scale(1);

      const scaleWidth = maxWidth / width;
      const scaleHeight = maxHeight / height;
      const scale = Math.min(scaleWidth, scaleHeight, 1);

      const scaledWidth = width * scale;
      const scaledHeight = height * scale;

      const x = margin + (maxWidth - scaledWidth) / 2;
      const y = margin + (maxHeight - scaledHeight) / 2;

      const page = pdfDoc.addPage([pageWidth, pageHeight]);
      page.drawImage(image, {
        x,
        y,
        width: scaledWidth,
        height: scaledHeight,
      });
    } catch (error) {
      continue;
    }
  }

  return await pdfDoc.save();
}

async function sendEmail(
  subject: string,
  body: string,
  attachments: Array<{
    filename: string;
    content: Uint8Array;
    contentType: string;
  }>,
  recipient: string
) {
  const transporter = nodemailer.createTransport(SMTP_CONFIG);

  const mailOptions = {
    from: Deno.env.get("EMAIL_FROM") || SMTP_CONFIG.auth.user,
    to: recipient,
    subject: subject,
    html: body,
    attachments: attachments.map((att) => ({
      filename: att.filename,
      content: Buffer.from(att.content),
      contentType: att.contentType,
    })),
  };

  const info = await transporter.sendMail(mailOptions);
  return info;
}

router.post("/", async (req: any, res: any) => {
  try {
    const jsonData = req.body;
    const sendAsPDF = jsonData.sendAsPDF === true || jsonData.sendAsPDF === "true";
    const recipient = jsonData.recipient;

    if (!recipient) {
      return res.status(400).json({ error: "Recipient email is required" });
    }

    const photos: PhotoFile[] = [];

    for (const [key, value] of Object.entries(jsonData)) {
      if (key.startsWith("img")) {
        const photoData = value as any;
        photos.push({
          data: photoData.data,
          name: photoData.name,
          type: photoData.type,
        });
      }
    }

    if (photos.length === 0) {
      return res.status(400).json({ error: "No photos received" });
    }

    if (sendAsPDF) {
      const pdfBytes = await createPDFFromImages(photos);

      await sendEmail(
        "PDF",
        `<h2>${photos.length} photos at ${new Date().toLocaleString()}</h2>`,
        [
          {
            filename: `photos_${Date.now()}.pdf`,
            content: pdfBytes,
            contentType: "application/pdf",
          },
        ],
        recipient
      );

      return res.status(200).json({
        success: true,
        photos: photos.length,
      });
    } else {

      const attachments = photos.map((photo) => {
        const base64Data = photo.data.split(",")[1];
        
        const binaryString = atob(base64Data);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }

        return {
          filename: photo.name,
          content: bytes,
          contentType: photo.type,
        };
      });

      await sendEmail(
        "PHOTOS",
        `<h2>${photos.length} photos at ${new Date().toLocaleString()}</h2>`,
        attachments,
        recipient
      );

      return res.status(200).json({
        success: true,
        message: "Images sent by email",
        photos: photos.length,
      });
    }
  } catch (error: any) {
    return res.status(500).json({
      error: "Error processing photos"    });
  }
});

export default router;