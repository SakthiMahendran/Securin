#!/usr/bin/env python3
"""
Sample script to load US_recipes.json data
Place this script in the same directory as your US_recipes.json file
"""

import sys
import os

# Add the path to the fix_data_loader module
sys.path.append(r'E:\Securin')

from fix_data_loader import RecipeDataLoader

def main():
    # Path to your US_recipes.json file
    json_file = "US_recipes.json"  # Update this path as needed
    
    if not os.path.exists(json_file):
        print(f"Error: {json_file} not found in current directory")
        print("Please ensure the US_recipes.json file is in the same directory as this script")
        return
    
    # Initialize the loader
    loader = RecipeDataLoader(db_path=r"E:\Securin\CulinaryHub-Pro\database\recipes.db")
    
    # Clear existing data
    print("Clearing existing database...")
    loader.clear_database()
    
    # Load new data
    print("Loading data from JSON file...")
    success = loader.load_from_json_file(json_file)
    
    if success:
        print(f"\nData loading completed!")
        print(f"Successfully loaded: {loader.success_count} records")
        print(f"Failed records: {len(loader.failed_records)}")
        
        if loader.failed_records:
            print("\nFirst 5 failed records:")
            for i, failed in enumerate(loader.failed_records[:5]):
                print(f"  {i+1}. Error: {failed['error']}")
    else:
        print("Data loading failed!")

if __name__ == "__main__":
    main()
