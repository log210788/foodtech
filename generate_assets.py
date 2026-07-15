import os
import qrcode
from PIL import Image, ImageDraw, ImageFont

def generate_clean_qrcode(url, output_path, fill_color="#0A2540", back_color="#FFFFFF"):
    try:
        print(f"Generating clean QR Code for {url}...")
        qr = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_H,
            box_size=10,
            border=4,
        )
        qr.add_data(url)
        qr.make(fit=True)

        # Create PIL Image
        qr_img = qr.make_image(fill_color=fill_color, back_color=back_color).convert('RGBA')
        qr_img.save(output_path)
        print(f"Saved clean QR code to {output_path}")
        return qr_img
    except Exception as e:
        print(f"Error generating QR code: {e}")
        return None

def create_obs_overlay_card(qr_img, output_path):
    try:
        print("Generating OBS webcam overlay card...")
        # Card settings
        card_w, card_h = 420, 520
        # Create image with transparent background (RGBA)
        card = Image.new("RGBA", (card_w, card_h), (0, 0, 0, 0))
        draw = ImageDraw.Draw(card)
        
        # Colors: Deep navy background with glassmorphism look (semi-transparent)
        bg_color = (10, 37, 64, 220)       # Deep slate navy with ~86% opacity
        border_color = (0, 209, 178, 255)  # Bright turquoise/teal accent
        text_color = (255, 255, 255, 255)  # White text
        sub_text_color = (0, 209, 178, 255) # Accent color for key words

        # Draw rounded card body
        draw.rounded_rectangle(
            [(10, 10), (card_w - 10, card_h - 10)],
            radius=20,
            fill=bg_color,
            outline=border_color,
            width=3
        )
        
        # Load Windows Font (Segoe UI is clean and modern, falls back to default if not found)
        font_path = "C:\\Windows\\Fonts\\segoeui.ttf"
        font_bold_path = "C:\\Windows\\Fonts\\segoeuib.ttf"
        
        try:
            font_title = ImageFont.truetype(font_bold_path, 22)
            font_subtitle = ImageFont.truetype(font_path, 16)
            font_footer = ImageFont.truetype(font_path, 13)
        except Exception:
            print("System fonts not found, using default font...")
            font_title = ImageFont.load_default()
            font_subtitle = ImageFont.load_default()
            font_footer = ImageFont.load_default()

        # Add Titles
        # Center title text
        title_text = "TEACHER LEWIS"
        w_title = draw.textlength(title_text, font=font_title)
        draw.text(((card_w - w_title) // 2, 35), title_text, fill=text_color, font=font_title)

        subtitle_text = "Scan to Book a Lesson!"
        w_sub = draw.textlength(subtitle_text, font=font_subtitle)
        draw.text(((card_w - w_sub) // 2, 70), subtitle_text, fill=sub_text_color, font=font_subtitle)

        # Place the QR Code in the middle
        # Resize QR code to fit neatly
        qr_size = 260
        qr_resized = qr_img.resize((qr_size, qr_size), Image.Resampling.LANCZOS)
        
        # Position QR code
        qr_x = (card_w - qr_size) // 2
        qr_y = 110
        card.alpha_composite(qr_resized, (qr_x, qr_y))

        # Add decorative border around QR code
        draw.rectangle(
            [(qr_x - 2, qr_y - 2), (qr_x + qr_size + 2, qr_y + qr_size + 2)],
            outline=(255, 255, 255, 100),
            width=2
        )

        # Add Footer / Call to Action details
        footer_line1 = "Interactive English Classes"
        w_f1 = draw.textlength(footer_line1, font=font_subtitle)
        draw.text(((card_w - w_f1) // 2, 395), footer_line1, fill=text_color, font=font_subtitle)

        footer_line2 = "Preply Top Teacher"
        w_f2 = draw.textlength(footer_line2, font=font_footer)
        draw.text(((card_w - w_f2) // 2, 425), footer_line2, fill=sub_text_color, font=font_footer)

        footer_line3 = "teachelewis88@gmail.com"
        w_f3 = draw.textlength(footer_line3, font=font_footer)
        draw.text(((card_w - w_f3) // 2, 450), footer_line3, fill=text_color, font=font_footer)

        # Save card
        card.save(output_path, "PNG")
        print(f"Saved OBS overlay card to {output_path}")
        
    except Exception as e:
        print(f"Error generating OBS overlay card: {e}")

def main():
    workspace_dir = os.path.dirname(os.path.abspath(__file__))
    
    # Default target URL: points to the teacher portfolio website
    # When deployed, it will be something like https://teachelewis88.github.io/
    target_url = "https://teachelewis88.github.io/"
    
    qr_output = os.path.join(workspace_dir, "qrcode_clean.png")
    overlay_output = os.path.join(workspace_dir, "webcam_overlay_card.png")
    
    # Generate QR Code
    qr_img = generate_clean_qrcode(target_url, qr_output)
    
    if qr_img:
        # Generate OBS Card Overlay
        create_obs_overlay_card(qr_img, overlay_output)

if __name__ == "__main__":
    main()
