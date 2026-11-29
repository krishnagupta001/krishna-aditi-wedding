/*
  ─────────────────────────────────────────────────────────────────────────────
  WEDDING DETAILS
  Every name, date, number and link on the invite comes from this file.
  Change the text between the quotes. Keep the quotes, commas and brackets.
  A "\n" inside text starts a new line on the card.
  ─────────────────────────────────────────────────────────────────────────────
*/
window.INVITE = {
  // Browser tab title. (Link-preview text for WhatsApp lives in index.html <head>.)
  pageTitle: "Krishna & Aditi · Wedding Invitation",

  // Card 1: Shri Ganesh. Each shloka line fades in word by word.
  ganesh: {
    invocation: "ॐ श्री गणेशाय नमः",
    shloka: [
      "वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ।",
      "निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥",
    ],
  },

  // Background music: starts when the guest taps "Open the invitation" on the opening screen,
  // and plays on a loop. The round button in the bottom corner turns it off and on.
  // To change the song, put the new file in the assets folder and change the name here
  // (capital letters must match). Leave src empty ("") for no music and no opening screen.
  music: {
    src: "assets/Navrai_Majhi.mp3",
    // The file already starts 18 seconds into the song (the full song is in reference/user/),
    // so it starts there on every phone. Use startAt only to skip further into this file.
    startAt: 0,
    volume: 0.7,    // 0 to 1 (iPhones ignore this and use the phone's volume)
  },

  // Card 2: the scroll. Shows only the K & A logo until a guest taps it.
  // (The logo is the picture assets/emblem.webp.)
  scroll: {
    label: "Wedding Invitation",
    names: ["Krishna", "Aditi"],
    joiner: "and",
    date: "20th Feb 2027, Saturday",
    place: "The Grandeur Banquet & Resort, Etah",
  },

  // Tapping the date on the scroll offers "Add to calendar" with these details.
  // If both times are left empty, the event is saved as all-day, from date to endDate.
  calendar: {
    title: "Krishna & Aditi's Wedding",
    date: "2027-02-20",      // year-month-day
    endDate: "",             // last day, only for an event over several days
    startTime: "10:00",      // 24-hour clock, venue time
    endTime: "23:00",        // no end time was given: change it if you like
    utcOffset: "+05:30",     // India
    location: "The Grandeur Banquet and Resort, Nidhauli Road, Etah, Uttar Pradesh",
    details: "19 Feb: Haldi 11:00 am, Sangeet & Engagement 7:00 pm.\n20 Feb: Shubh Vivah 10:00 am, Reception 7:00 pm.\n21 Feb: Bidaai 8:00 am.",
    remindDayBefore: true,
  },

  // Card 3 (the invite is from the groom's family)
  families: {
    request: "Shri Updesh Babu and Smt. Pramila Gupta\nrequest your gracious presence\nat the wedding of their son",
    first: "Krishna Gupta",
    joiner: "with",
    second: "Aditi Gupta",
    secondParents: "D/o Shri Manish Gupta\nand Smt. Soniya Gupta",
  },

  // Card 4: functions, swiped sideways. "art" picks the artwork:
  // "haldi" (umbrella), "sangeet" (gramophone), "vivah" (brass set),
  // "mehndi" (pomegranate vine), "bidaai" (hanging bells and lotuses).
  // theme = the dress code shown under the card: a name and up to 4 colour dots.
  // Leave theme out to show no dress code.
  celebrations: {
    kicker: "19 – 21 Feb 2027",
    title: "The Celebrations",
    hint: "Swipe to see all five, tap one to open it",
    events: [
      {
        art: "haldi",
        name: "Haldi",
        day: "19th",
        dateLine: "Feb 2027, Friday",
        blurb: "Join us for a carnival-themed haldi,\nfull of colour, fun and activities",
        timings: [{ time: "11:00 am onwards" }],
        venue: "at The Grandeur\nBanquet & Resort, Etah",
        when: "19 Feb, 11:00 am",
        theme: { name: "Shades of yellow", colours: ["#f2c230", "#f7d96b", "#fbeaa6"] },
      },
      {
        art: "sangeet",
        name: "Sangeet &\nEngagement",
        day: "19th",
        dateLine: "Feb 2027, Friday",
        blurb: "An evening of dance, music\nand celebration",
        timings: [{ time: "7:00 pm onwards" }],
        venue: "at The Grandeur\nBanquet & Resort, Etah",
        when: "19 Feb, 7:00 pm",
        theme: { name: "Black, navy & gold", colours: ["#1b1b1d", "#1d2b57", "#c8a04a"] },
      },
      {
        art: "vivah",
        name: "Shubh Vivah",
        day: "20th",
        dateLine: "Feb 2027, Saturday",
        blurb: "Join us for Ghudchadhi, Baraat,\nJaymala and Phere.\nWe would love every member\nof the family with us",
        timings: [{ time: "10:00 am onwards" }],
        venue: "at The Grandeur\nBanquet & Resort, Etah",
        when: "20 Feb, 10:00 am",
        theme: { name: "Royal pastels", colours: ["#e8b6c0", "#c6b6e2", "#bde1cd", "#e9d5a6"] },
      },
      {
        art: "mehndi",
        name: "Reception",
        day: "20th",
        dateLine: "Feb 2027, Saturday",
        blurb: "Join us for an evening of\ncelebration, music and\nimpromptu dance performances",
        timings: [{ time: "7:00 pm onwards" }],
        venue: "at The Grandeur\nBanquet & Resort, Etah",
        when: "20 Feb, 7:00 pm",
        theme: { name: "Black, navy & gold", colours: ["#1b1b1d", "#1d2b57", "#c8a04a"] },
      },
      {
        art: "bidaai",
        name: "Bidaai",
        day: "21st",
        dateLine: "Feb 2027, Sunday",
        blurb: "Join us for the Bidaai,\na heartfelt farewell as the couple\nbegins a new journey together",
        timings: [{ time: "8:00 am onwards" }],
        venue: "at The Grandeur\nBanquet & Resort, Etah",
        when: "21 Feb, 8:00 am",
      },
    ],
  },

  // Pre-wedding photos, swiped sideways. Hidden for now: the row (heading included) stays
  // off the page while this list is empty. Adding photo paths brings it back automatically,
  // between the celebrations and the RSVP. Put the photos in the assets/photos/ folder, e.g.
  //   photos: ["assets/photos/1.jpg", "assets/photos/2.jpg"],
  prewedding: {
    kicker: "Krishna & Aditi",
    title: "Pre-wedding Shoot",
    hint: "Swipe for more, tap a photo to see it full size",
    photos: [],
  },

  // Card 5
  rsvp: {
    message: "Your gracious presence will make\nour celebration truly special",
    message2: "We look forward to celebrating\nthis joyous occasion with you",
    contacts: [
      { name: "Shri Updesh Babu", phone: "+91 88649 41100" },
      { name: "Shri Ayush Gupta", phone: "+91 82798 47762" },
      { name: "Shri Krishna Gupta", phone: "+91 79060 60516" },
    ],
  },

  // Card 6: venue and the Google Maps button.
  venue: {
    name: "The Grandeur\nBanquet & Resort",
    address: "Nidhauli Road, Etah,\nUttar Pradesh",
    note: "All celebrations are held\nat the resort",
    mapsUrl: "https://maps.app.goo.gl/McGYtVHEicjzkRVF8",   // the Google Maps link to open
    mapsQuery: "The Grandeur Banquet and Resort, Etah",      // used only if mapsUrl is empty
  },
};
