/*
  TEST FIXTURE, not part of the website.
  The sample details printed on the reference invite PDF (Vivek & Tanya). The calibration
  screenshots load this instead of site/js/config.js, so every card can be compared with the
  reference card line by line, with the same words on both sides.
*/
window.INVITE = {
  pageTitle: "Vivek & Tanya · Wedding Invitation",
  ganesh: {
    invocation: "ॐ श्री गणेशाय नमः",
    shloka: [
      "वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ।",
      "निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥",
    ],
  },
  scroll: {
    monogram: ["V", "T"],
    label: "Wedding Invitation",
    names: ["Vivek", "Tanya"],
    joiner: "and",
    date: "21st Feb 2027, Sunday",
    place: "Rambagh Palace, Jaipur",
  },
  calendar: {
    title: "Vivek & Tanya's Wedding",
    date: "2027-02-21",
    endDate: "",
    startTime: "19:00",
    endTime: "23:30",
    utcOffset: "+05:30",
    location: "Rambagh Palace, Jaipur",
    details: "Baraat 7:00 pm onwards, dinner 8:00 pm onwards.",
    remindDayBefore: true,
  },
  families: {
    request: "Smt. Meera Kapoor requests your gracious presence\nat the wedding of her daughter",
    first: "Tanya Kapoor",
    joiner: "with",
    second: "Vivek Sharma",
    secondParents: "S/o Shri Anil Sharma\nand Smt. Sunita Sharma",
  },
  celebrations: {
    kicker: "20 & 21 Feb 2027",
    title: "The Celebrations",
    hint: "Swipe to see all four, tap one to open it",
    events: [
      {
        art: "mehndi", name: "Mehndi", day: "20th", dateLine: "Feb 2027, Saturday",
        blurb: "Join us for a colorful morning of\nmehendi, laughter and music",
        timings: [{ time: "11:00 am onwards" }],
        venue: "at Poolside,\nRambagh Palace, Jaipur", when: "20 Feb, 11:00 am",
        theme: { name: "Shades of green", colours: ["#56733a", "#8ba75e", "#c8d9a1"] },
      },
      {
        art: "sangeet", name: "Sangeet", day: "20th", dateLine: "Feb 2027, Saturday",
        blurb: "A night of song, dance, laughter\nand unforgettable memories",
        timings: [{ label: "Ring Exchange", time: "7:00 pm onwards" }, { label: "Dinner", time: "8:00 pm onwards" }],
        venue: "at Main Lawn,\nRambagh Palace, Jaipur", when: "20 Feb, 7:00 pm",
        theme: { name: "Jewel tones & sparkle", colours: ["#155b4b", "#8c1d3b", "#2a3f8c"] },
      },
      {
        art: "haldi", name: "Haldi", day: "21st", dateLine: "Feb 2027, Sunday",
        blurb: "Join us for a bright and joyful haldi\nmorning filled with turmeric,\ntradition and smiles",
        timings: [{ time: "11:00 am onwards" }],
        venue: "at Poolside,\nRambagh Palace, Jaipur", when: "21 Feb, 11:00 am",
        theme: { name: "Yellow & white", colours: ["#f0c330", "#f7df8c", "#ffffff"] },
      },
      {
        art: "vivah", name: "Shubh Vivah", day: "21st", dateLine: "Feb 2027, Sunday",
        blurb: "Join us for a lively wedding evening\nas the baraat arrives and the varmala\nmarks the beginning of a\nbeautiful journey together",
        timings: [{ label: "Baraat", time: "7:00 pm onwards" }, { label: "Dinner", time: "8:00 pm onwards" }],
        venue: "at Main Lawn,\nRambagh Palace, Jaipur", when: "21 Feb, 7:00 pm",
        theme: { name: "Royal pastels", colours: ["#e8c3c6", "#c9d4ea", "#e9d9ae"] },
      },
    ],
  },
  prewedding: {
    kicker: "Vivek & Tanya",
    title: "Pre-wedding Shoot",
    hint: "Swipe for more, tap a photo to see it full size",
    photos: [],
  },
  wishes: {
    heading: "For Vivek & Tanya",
    whatsapp: "",
    featured: [
      { text: "Wishing you both a lifetime of laughter, adventure and love. See you at the mandap!", from: "Ananya" },
      { text: "So happy for you two. Save us a spot on the dance floor at the Sangeet!", from: "Rahul & Kavya" },
    ],
  },
  photoAlbum: { heading: "For Vivek & Tanya", uploadUrl: "" },
  rsvp: {
    message: "Your gracious presence will make\nour celebration truly special",
    message2: "We look forward to celebrating\nthis joyous occasion with you",
    contacts: [
      { name: "Shri Rohit Kapoor", phone: "+91 98XXX XXX01" },
      { name: "Shri Karan Kapoor", phone: "+91 98XXX XXX02" },
      { name: "Smt. Meera Kapoor", phone: "+91 98XXX XXX03" },
    ],
  },
  venue: {
    name: "Rambagh\nPalace",
    address: "Bhawani Singh Road,\nJaipur, Rajasthan",
    note: "All celebrations are held\nat the palace grounds",
    mapsUrl: "",
    mapsQuery: "Rambagh Palace, Jaipur",
  },
};
