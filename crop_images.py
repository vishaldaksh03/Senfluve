import os
from PIL import Image

output_dir = r"c:\Users\ASD\Desktop\abc perfume\client\public\images"
if not os.path.exists(output_dir):
    os.makedirs(output_dir)

images_to_crop = {
    r"C:\Users\ASD\Downloads\Gemini_Generated_Image_4m6d574m6d574m6d.png": "combined.png",
    r"C:\Users\ASD\Downloads\Gemini_Generated_Image_6jhmnr6jhmnr6jhm.png": "midnight-silk.png",
    r"C:\Users\ASD\Downloads\Gemini_Generated_Image_uxmdf7uxmdf7uxmd.png": "aura.png",
    r"C:\Users\ASD\Downloads\Gemini_Generated_Image_xkt8enxkt8enxkt5567.png": "eternal-bloom.png",
    r"C:\Users\ASD\Downloads\Gemini_Generated_Image_xkt8enxkt8enxkt8.png": "dawn-dew.png",
}

for input_path, output_name in images_to_crop.items():
    if os.path.exists(input_path):
        img = Image.open(input_path)
        width, height = img.size
        
        # Crop 45 pixels from the bottom
        cropped_img = img.crop((0, 0, width, height - 42))
        
        output_path = os.path.join(output_dir, output_name)
        cropped_img.save(output_path)
        print(f"Successfully cropped and saved {output_name}")
    else:
        print(f"Error: Could not find {input_path}")
