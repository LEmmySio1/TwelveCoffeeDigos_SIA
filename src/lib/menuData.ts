// Menu data for Twelve Coffee Roastery

// Import drink images
import blackHole from "@/assets/drinks/black-hole.jpg";
import barcelona from "@/assets/drinks/barcelona.jpg";
import milkyway from "@/assets/drinks/milkyway.jpg";
import whiteNoise from "@/assets/drinks/white-noise.jpg";
import afterdark from "@/assets/drinks/afterdark.jpg";
import firstDose from "@/assets/drinks/first-dose.jpg";
import godfather from "@/assets/drinks/godfather.jpg";
import decemberAffair from "@/assets/drinks/december-affair.jpg";
import dulceDeLeche from "@/assets/drinks/dulce-de-leche.jpg";
import loveThunder from "@/assets/drinks/love-thunder.jpg";
import madrid from "@/assets/drinks/madrid.jpg";
import pickMeUp from "@/assets/drinks/pick-me-up.jpg";
import shibuyaCrossing from "@/assets/drinks/shibuya-crossing.jpg";
import ceremonialMatcha from "@/assets/drinks/ceremonial-matcha.jpg";
import matchaCreamFrappe from "@/assets/drinks/matcha-cream-frappe.jpg";
import signatureMatcha from "@/assets/drinks/signature-matcha.jpg";
import strawberryMatcha from "@/assets/drinks/strawberry-matcha.jpg";
import honeyLemonade from "@/assets/drinks/honey-lemonade.jpg";
import honeyOrange from "@/assets/drinks/honey-orange.jpg";
import malagosHotChocolate from "@/assets/drinks/malagos-hot-chocolate.jpg";
import malagosIcedChocolate from "@/assets/drinks/malagos-iced-chocolate.jpg";
import passionXSoda from "@/assets/drinks/passion-x-soda.jpg";
import strawberryMilk from "@/assets/drinks/strawberry-milk.jpg";
import ubePastillas from "@/assets/drinks/ube-pastillas.jpg";
import acaiMixedBerries from "@/assets/drinks/acai-mixed-berries.jpg";
import cranberryPomegranate from "@/assets/drinks/cranberry-pomegranate.jpg";
import mangoPassionfruit from "@/assets/drinks/mango-passionfruit.jpg";
import mixedBerriesFrappe from "@/assets/drinks/mixed-berries-frappe.jpg";
import nutellaHazelnut from "@/assets/drinks/nutella-hazelnut.jpg";
import tresLeches from "@/assets/drinks/tres-leches.jpg";

export interface MenuItem {
  id: string;
  name: string;
  subtitle?: string;
  price: number;
  category: string;
  image: string;
}

export const MENU_CATEGORIES = [
  "All",
  "Twelve Classics",
  "Cold Brew",
  "Twelve Signature",
  "Matcha Club",
  "Non-Coffee Based",
  "Fruit Tea Freshers",
  "Frappe",
] as const;

export type MenuCategory = typeof MENU_CATEGORIES[number];

export const MENU_ITEMS: MenuItem[] = [
  // Twelve Classics
  { id: "1", name: "Black Hole", subtitle: "Americano", price: 120, category: "Twelve Classics", image: blackHole },
  { id: "2", name: "Barcelona", subtitle: "Muscovado Iced-Shaken Oatmilk Espresso", price: 160, category: "Twelve Classics", image: barcelona },
  { id: "3", name: "Milkyway", subtitle: "White Mocha", price: 150, category: "Twelve Classics", image: milkyway },
  { id: "4", name: "White Noise", subtitle: "Caffè Latte", price: 140, category: "Twelve Classics", image: whiteNoise },
  
  // Cold Brew
  { id: "5", name: "Afterdark", subtitle: "Brown Sugar Shaken Cold Brew", price: 150, category: "Cold Brew", image: afterdark },
  { id: "6", name: "First Dose", subtitle: "Classic White Cold Brew", price: 140, category: "Cold Brew", image: firstDose },
  { id: "7", name: "Godfather", subtitle: "Vanilla Seasalt Coldbrew Foam", price: 160, category: "Cold Brew", image: godfather },
  
  // Twelve Signature
  { id: "8", name: "December Affair", subtitle: "Mocha ala Mode", price: 180, category: "Twelve Signature", image: decemberAffair },
  { id: "9", name: "Dulce de Leche", subtitle: "Caramel Machiatto", price: 170, category: "Twelve Signature", image: dulceDeLeche },
  { id: "10", name: "Love & Thunder", subtitle: "White Chocolate Strawberry Latte", price: 180, category: "Twelve Signature", image: loveThunder },
  { id: "11", name: "Madrid", subtitle: "Spanish Latte", price: 160, category: "Twelve Signature", image: madrid },
  { id: "12", name: "Pick Me Up!", subtitle: "Tiramisu Latte", price: 180, category: "Twelve Signature", image: pickMeUp },
  { id: "13", name: "Shibuya Crossing", subtitle: "Matcha Machiatto", price: 175, category: "Twelve Signature", image: shibuyaCrossing },
  
  // Matcha Club
  { id: "14", name: "Ceremonial Matcha Latte", price: 160, category: "Matcha Club", image: ceremonialMatcha },
  { id: "15", name: "Matcha Cream Frappe", price: 170, category: "Matcha Club", image: matchaCreamFrappe },
  { id: "16", name: "Signature Matcha Latte", price: 165, category: "Matcha Club", image: signatureMatcha },
  { id: "17", name: "Strawberry Matcha Latte", price: 175, category: "Matcha Club", image: strawberryMatcha },
  
  // Non-Coffee Based
  { id: "18", name: "Fresh Honey Lemonade", price: 110, category: "Non-Coffee Based", image: honeyLemonade },
  { id: "19", name: "Fresh Honey Orange Juice", price: 120, category: "Non-Coffee Based", image: honeyOrange },
  { id: "20", name: "Malagos Hot Chocolate", price: 140, category: "Non-Coffee Based", image: malagosHotChocolate },
  { id: "21", name: "Malagos Iced Chocolate", price: 150, category: "Non-Coffee Based", image: malagosIcedChocolate },
  { id: "22", name: "Passion-X Soda", price: 100, category: "Non-Coffee Based", image: passionXSoda },
  { id: "23", name: "Strawberry Milk", price: 120, category: "Non-Coffee Based", image: strawberryMilk },
  { id: "24", name: "Ube Pastillas Latte", price: 160, category: "Non-Coffee Based", image: ubePastillas },
  
  // Fruit Tea Freshers
  { id: "25", name: "Acai Mixed Berries Tea Fresher", price: 140, category: "Fruit Tea Freshers", image: acaiMixedBerries },
  { id: "26", name: "Cranberry Pomegranate Tea Fresher", price: 140, category: "Fruit Tea Freshers", image: cranberryPomegranate },
  { id: "27", name: "Mango Passionfruit Tea Fresher", price: 140, category: "Fruit Tea Freshers", image: mangoPassionfruit },
  
  // Frappe
  { id: "28", name: "Mixed Berries Frappe", price: 160, category: "Frappe", image: mixedBerriesFrappe },
  { id: "29", name: "Nutella Hazelnut Frappe", price: 170, category: "Frappe", image: nutellaHazelnut },
  { id: "30", name: "Tres Leches Caramel Frappe", price: 175, category: "Frappe", image: tresLeches },
];

export const SIZE_OPTIONS = [
  { value: "12", label: "12 oz", modifier: 0 },
  { value: "16", label: "16 oz", modifier: 20 },
] as const;
