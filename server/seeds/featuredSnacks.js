import 'dotenv/config'
import mongoose from 'mongoose'
import Snack from '../models/Snack.js'

const SNACKS = [
  {
    barcode: 'seed-doritos',
    name: 'Doritos Nacho Cheese',
    brand: 'Frito-Lay',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/Nacho_Cheese_Flavor_Doritos_Ready_to_Party.jpg/250px-Nacho_Cheese_Flavor_Doritos_Ready_to_Party.jpg',
    nutrition: { calories: 140, fat: 7, sugar: 1, protein: 2 }
  },
  {
    barcode: 'seed-lays',
    name: "Lay's Classic Potato Chips",
    brand: "Lay's",
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c4/Lay%27s_2025.svg/250px-Lay%27s_2025.svg.png",
    nutrition: { calories: 160, fat: 10, sugar: 1, protein: 2 }
  },
  {
    barcode: 'seed-cheetos',
    name: 'Cheetos Crunchy',
    brand: 'Frito-Lay',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/CheetosCrop.jpg/250px-CheetosCrop.jpg',
    nutrition: { calories: 160, fat: 10, sugar: 1, protein: 2 }
  },
  {
    barcode: 'seed-pringles',
    name: 'Pringles Original',
    brand: 'Pringles',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/en/thumb/f/f6/Pringles_2021.svg/120px-Pringles_2021.svg.png',
    nutrition: { calories: 150, fat: 9, sugar: 1, protein: 2 }
  },
  {
    barcode: 'seed-oreo',
    name: 'Oreo Original Cookies',
    brand: 'Nabisco',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/Oreo-Two-Cookies.png/250px-Oreo-Two-Cookies.png',
    nutrition: { calories: 160, fat: 7, sugar: 14, protein: 1 }
  },
  {
    barcode: 'seed-cheezit',
    name: 'Cheez-It Original Crackers',
    brand: 'Sunshine',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/46/Cheez-It-Crackers.jpg/250px-Cheez-It-Crackers.jpg',
    nutrition: { calories: 150, fat: 8, sugar: 0, protein: 3 }
  },
  {
    barcode: 'seed-takis',
    name: 'Takis Fuego',
    brand: 'Barcel',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/Barcel_Guacamole_Takis.jpg/250px-Barcel_Guacamole_Takis.jpg',
    nutrition: { calories: 140, fat: 7, sugar: 1, protein: 2 }
  },
  {
    barcode: 'seed-goldfish',
    name: 'Goldfish Cheddar Crackers',
    brand: 'Pepperidge Farm',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Goldfish-Crackers.jpg/250px-Goldfish-Crackers.jpg',
    nutrition: { calories: 140, fat: 5, sugar: 1, protein: 3 }
  },
  {
    barcode: 'seed-fritos',
    name: 'Fritos Original Corn Chips',
    brand: 'Frito-Lay',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/Fritos_on_a_white_background.jpg/250px-Fritos_on_a_white_background.jpg',
    nutrition: { calories: 160, fat: 10, sugar: 0, protein: 2 }
  },
  {
    barcode: 'seed-poptarts',
    name: 'Pop-Tarts Strawberry',
    brand: "Kellogg's",
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Strawberry-Pop-Tarts.jpg/250px-Strawberry-Pop-Tarts.jpg',
    nutrition: { calories: 200, fat: 5, sugar: 16, protein: 2 }
  },
  {
    barcode: 'seed-sourpatch',
    name: 'Sour Patch Kids',
    brand: 'Mondelez',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4a/Sour-Patch-Kids.jpg/250px-Sour-Patch-Kids.jpg',
    nutrition: { calories: 150, fat: 0, sugar: 34, protein: 0 }
  },
  {
    barcode: 'seed-mms',
    name: "M&M's Milk Chocolate",
    brand: 'Mars',
    imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e7/M%26M%27s_Chocolate_Candies.jpg/250px-M%26M%27s_Chocolate_Candies.jpg",
    nutrition: { calories: 240, fat: 10, sugar: 31, protein: 2 }
  }
]

await mongoose.connect(process.env.MONGO_URI)

let inserted = 0
for (const snack of SNACKS) {
  await Snack.findOneAndUpdate(
    { barcode: snack.barcode },
    { $setOnInsert: snack },
    { upsert: true }
  )
  inserted++
}

console.log(`Seeded ${inserted} snacks`)
await mongoose.disconnect()
