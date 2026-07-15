import os
import time
import fitz # PyMuPDF

def render_pdf_to_images(pdf_path, output_dir, dpi=130, quality=80):
    start_time = time.time()
    
    if not os.path.exists(pdf_path):
        print(f"Error: PDF file not found at {pdf_path}")
        return
        
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)
        print(f"Created output directory: {output_dir}")
        
    print(f"Opening PDF: {pdf_path}")
    doc = fitz.open(pdf_path)
    total_pages = len(doc)
    print(f"Total pages to render: {total_pages}")
    
    # We will render page by page
    for i in range(total_pages):
        page_num = i + 1
        page = doc.load_page(i)
        
        # Render page using a zoom matrix derived from DPI (72 dpi is default)
        zoom = dpi / 72
        matrix = fitz.Matrix(zoom, zoom)
        
        # Get render pixmap
        pix = page.get_pixmap(matrix=matrix, alpha=False)
        
        # Build image filename, zero-padded for sorting (page_001.jpg, page_002.jpg, etc.)
        img_name = f"page_{page_num:03d}.jpg"
        img_path = os.path.join(output_dir, img_name)
        
        # Save as JPEG
        pix.save(img_path, "jpg")
        
        # Print progress every 10 pages
        if page_num % 10 == 0 or page_num == total_pages:
            print(f"Rendered page {page_num}/{total_pages} ({(page_num/total_pages)*100:.1f}%)")
            
    end_time = time.time()
    print(f"Finished rendering in {end_time - start_time:.2f} seconds.")
    print(f"Images are saved in: {output_dir}")

if __name__ == "__main__":
    pdf_path = r"c:\Users\PC7\OneDrive\Desktop\teacherLewis\book\English for Everyone Junior Beginners Practice Book Look, Listen, Learn, and Practise (DORLING KINDERSLEY LTD.) (z-library.sk, 1lib.sk, z-lib.sk).pdf"
    workspace_dir = r"c:\Users\PC7\OneDrive\Desktop\teacherLewis"
    output_dir = os.path.join(workspace_dir, "pages")
    
    # Render at 130 DPI (perfect balance of screen clarity and file size, ~1000px width)
    render_pdf_to_images(pdf_path, output_dir, dpi=130, quality=75)
