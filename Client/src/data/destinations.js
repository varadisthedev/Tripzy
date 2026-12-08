// src/data/destinations.js

import { heroImage } from "./heroImages";

// ===============================
// KASHMIR IMAGES
// ===============================
import srinagar from "../assets/images/Srinagar.avif";
import gulmarg from "../assets/images/Gulmarg.avif";
import pahalgam from "../assets/images/Pahalgam.avif";
import sonamarg from "../assets/images/Sonamarg.avif";

// ===============================
// RAJASTHAN IMAGES
// ===============================
import jaisalmer from "../assets/images/Jaisalmer.avif";
import jaipur from "../assets/images/Jaipur.avif";
import udaipur from "../assets/images/Udaipur.avif";
import jodhpur from "../assets/images/Jodhpur.avif";

// ===============================
// KERALA IMAGES
// ===============================
import munnar from "../assets/images/Munnar.avif";
import alleppey from "../assets/images/Alleppey.avif";
import kochi from "../assets/images/Kochi.avif";
import varkala from "../assets/images/Varkala.avif";

// ===============================
// GOA IMAGES
// ===============================
import panjim from "../assets/images/Panjim.avif";
import calangute from "../assets/images/Calangute.avif";
import anjuna from "../assets/images/Anjuna.avif";
import palolem from "../assets/images/Palolem.avif";

// ===============================
// MEGHALAYA IMAGES
// ===============================
import shillong from "../assets/images/Shillong.avif";
import cherrapunji from "../assets/images/Cherrapunji.avif";
import dawki from "../assets/images/Dawki.avif";
import mawlynnong from "../assets/images/Mawlynnong.avif";

// ===============================
// HIMACHAL IMAGES
// ===============================
import manali from "../assets/images/Manali.avif";
import shimla from "../assets/images/Shimla.avif";
import dharamshala from "../assets/images/Dharamshala.avif";
import spiti from "../assets/images/Spiti.avif";

// ===============================
// VARANASI IMAGES
// ===============================
import dashashwamedh from "../assets/images/Dashashwamedh.avif";
import sarnath from "../assets/images/Sarnath.avif";
import manikarnika from "../assets/images/Manikarnika.avif";
import kashiVishwanath from "../assets/images/KashiVishwanath.avif";

// ===============================
// LADAKH IMAGES
// ===============================
import leh from "../assets/images/Leh.avif";
import pangong from "../assets/images/Pangong.avif";
import nubra from "../assets/images/Nubra.avif";
import zanskar from "../assets/images/Zanskar.avif";

// Backgrounds are served from public/hero at three widths; see heroImages.js.
const hero = (slug, width) => {
  const { src, srcSet } = heroImage(slug, width);
  return { bgImage: src, bgSrcSet: srcSet };
};

// =====================================================
// DESTINATIONS
// =====================================================

export const destinations = [
  // ===============================
  // KASHMIR
  // ===============================
  {
    id: "kashmir",
    name: "Kashmir",
    tagline: "Where heaven touches earth.",
    description:
      "Snow-covered mountains, serene lakes, and timeless landscapes create journeys worth remembering forever.",
    ...hero("kashmir", 1535),
    accent: "#5bc8c8",

    places: [
      {
        name: "Srinagar",
        tag: "Dal Lake & Houseboats",
        image: srinagar,
      },
      {
        name: "Gulmarg",
        tag: "Asia's Finest Ski Resort",
        image: gulmarg,
      },
      {
        name: "Pahalgam",
        tag: "Valley of Shepherds",
        image: pahalgam,
      },
      {
        name: "Sonamarg",
        tag: "Meadow of Gold",
        image: sonamarg,
      },
    ],
  },


  // ===============================
  // RAJASTHAN
  // ===============================
  {
    id: "rajasthan",
    name: "Rajasthan",
    tagline: "Where every road tells a story.",
    description:
      "Discover India's timeless forts, vibrant cities, golden deserts, and unforgettable royal experiences.",
    ...hero("rajasthan", 1535),
    accent: "#e8a838",

    places: [
      {
        name: "Jaisalmer",
        tag: "The Golden City",
        image: jaisalmer,
      },
      {
        name: "Jaipur",
        tag: "The Pink City",
        image: jaipur,
      },
      {
        name: "Udaipur",
        tag: "City of Lakes",
        image: udaipur,
      },
      {
        name: "Jodhpur",
        tag: "The Blue City",
        image: jodhpur,
      },
    ],
  },


  // ===============================
  // KERALA
  // ===============================
  {
    id: "kerala",
    name: "Kerala",
    tagline: "God's Own Country.",
    description:
      "Drift through tranquil backwaters, lush green landscapes, and the slow, beautiful rhythm of the south.",
    ...hero("kerala", 1535),
    accent: "#34a853",

    places: [
      {
        name: "Munnar",
        tag: "Tea Garden Hills",
        image: munnar,
      },
      {
        name: "Alleppey",
        tag: "Backwater Paradise",
        image: alleppey,
      },
      {
        name: "Kochi",
        tag: "Queen of the Arabian Sea",
        image: kochi,
      },
      {
        name: "Varkala",
        tag: "Cliff-top Beach Village",
        image: varkala,
      },
    ],
  },


  // ===============================
  // GOA
  // ===============================
  {
    id: "goa",
    name: "Goa",
    tagline: "Where the sea meets freedom.",
    description:
      "Sun-drenched beaches, Portuguese architecture, vibrant nightlife, and the spirit of endless summer.",
    ...hero("goa", 1535),
    accent: "#ff7043",

    places: [
      {
        name: "Panjim",
        tag: "Heritage & Culture",
        image: panjim,
      },
      {
        name: "Calangute",
        tag: "Queen of Beaches",
        image: calangute,
      },
      {
        name: "Anjuna",
        tag: "Bohemian Paradise",
        image: anjuna,
      },
      {
        name: "Palolem",
        tag: "Crescent Beach Bliss",
        image: palolem,
      },
    ],
  },


  // ===============================
  // MEGHALAYA
  // ===============================
  {
    id: "meghalaya",
    name: "Meghalaya",
    tagline: "Where clouds are born.",
    description:
      "Discover mist-covered hills, living root bridges, hidden waterfalls, and a world entirely shaped by nature.",
    ...hero("meghalaya", 1672),
    accent: "#5bc8c8",

    places: [
      {
        name: "Shillong",
        tag: "Scotland of the East",
        image: shillong,
      },
      {
        name: "Cherrapunji",
        tag: "Wettest Place on Earth",
        image: cherrapunji,
      },
      {
        name: "Dawki",
        tag: "Crystal Clear Rivers",
        image: dawki,
      },
      {
        name: "Mawlynnong",
        tag: "Asia's Cleanest Village",
        image: mawlynnong,
      },
    ],
  },


  // ===============================
  // HIMACHAL PRADESH
  // ===============================
  {
    id: "himachal",
    name: "Himachal Pradesh",
    tagline: "Land of the Gods.",
    description:
      "Alpine meadows, pine-scented valleys, ancient temples, and some of the world's most dramatic mountain roads.",
    ...hero("himachal", 1672),
    accent: "#7c9cbf",

    places: [
      {
        name: "Manali",
        tag: "Gateway to Adventure",
        image: manali,
      },
      {
        name: "Shimla",
        tag: "Queen of Hills",
        image: shimla,
      },
      {
        name: "Dharamshala",
        tag: "Little Lhasa",
        image: dharamshala,
      },
      {
        name: "Spiti Valley",
        tag: "Middle Land",
        image: spiti,
      },
    ],
  },


  // ===============================
  // VARANASI
  // ===============================
  {
    id: "varanasi",
    name: "Varanasi",
    tagline: "Older than history itself.",
    description:
      "Experience the timeless rhythm of the Ganges, where spirituality, culture, and ancient history meet at dawn.",
    ...hero("varanasi", 1535),
    accent: "#f4a261",

    places: [
      {
        name: "Dashashwamedh Ghat",
        tag: "Grand Evening Aarti",
        image: dashashwamedh,
      },
      {
        name: "Sarnath",
        tag: "Where Buddha Taught",
        image: sarnath,
      },
      {
        name: "Manikarnika Ghat",
        tag: "The Burning Ghat",
        image: manikarnika,
      },
      {
        name: "Kashi Vishwanath",
        tag: "Sacred Shiva Temple",
        image: kashiVishwanath,
      },
    ],
  },


  // ===============================
  // LADAKH
  // ===============================
  {
    id: "ladakh",
    name: "Ladakh",
    tagline: "Where the sky begins.",
    description:
      "Ride beyond the ordinary — dramatic mountains, monastery-dotted ridges, and endless skies turn every road into an adventure.",
    ...hero("ladakh", 1535),
    accent: "#8ecae6",

    places: [
      {
        name: "Leh",
        tag: "Gateway to Ladakh",
        image: leh,
      },
      {
        name: "Pangong Lake",
        tag: "Sky-Blue High-Altitude Lake",
        image: pangong,
      },
      {
        name: "Nubra Valley",
        tag: "Valley of Flowers",
        image: nubra,
      },
      {
        name: "Zanskar",
        tag: "Frozen River Trek",
        image: zanskar,
      },
    ],
  },
];
