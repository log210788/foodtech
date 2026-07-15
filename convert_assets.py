import os
from PIL import Image, ImageOps
import pillow_heif

# Register HEIF opener with Pillow
pillow_heif.register_heif_opener()

def optimize_image(input_path, output_path, max_size=(800, 800), quality=85):
    try:
        print(f"Processing: {input_path} -> {output_path}...")
        img = Image.open(input_path)
        
        # Auto-rotate image based on EXIF orientation metadata
        img = ImageOps.exif_transpose(img)

        
        # Convert RGBA/HEIC to RGB if necessary for JPEG
        if img.mode in ('RGBA', 'LA') or (img.mode == 'P' and 'transparency' in img.info):
            img = img.convert('RGB')
        elif img.mode != 'RGB':
            img = img.convert('RGB')
            
        # Resize if it exceeds max size while preserving aspect ratio
        img.thumbnail(max_size, Image.Resampling.LANCZOS)
        
        # Save as optimized JPEG
        img.save(output_path, 'JPEG', quality=quality, optimize=True)
        print(f"Successfully saved optimized image to {output_path}")
    except Exception as e:
        print(f"Error processing {input_path}: {e}")

def main():
    workspace_dir = os.path.dirname(os.path.abspath(__file__))
    
    # 1. Convert HEIC to JPG
    heic_input = os.path.join(workspace_dir, "IMG_1273.heic")
    heic_output = os.path.join(workspace_dir, "profile_heic.jpg")
    if os.path.exists(heic_input):
        optimize_image(heic_input, heic_output, max_size=(800, 800), quality=85)
    else:
        print("IMG_1273.heic not found, skipping conversion.")
        
    # 2. Optimize and resize the main profile photo (IMG_2171.JPG)
    jpg_input = os.path.join(workspace_dir, "IMG_2171.JPG")
    jpg_output = os.path.join(workspace_dir, "profile_main.jpg")
    if os.path.exists(jpg_input):
        optimize_image(jpg_input, jpg_output, max_size=(800, 800), quality=85)
    else:
        print("IMG_2171.JPG not found, skipping optimization.")

if __name__ == "__main__":
    main()
