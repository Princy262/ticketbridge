// 0 -> A, 25 -> Z, 26 -> AA, 27 -> AB ...
export function rowLabel(index) {
  let n = index;
  let label = '';
  do {
    label = String.fromCharCode(65 + (n % 26)) + label;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return label;
}

// Turns the organizer's sections into seat documents.
// Row letters continue across sections: Gold = A-C, Silver = D-G, and so on.
// sections: [{ name, rows, seatsPerRow, price }]  (price in whole rupees)
export function buildLayout(eventId, sections) {
  let rowIndex = 0;
  const seats = [];

  const layout = sections.map((s) => {
    const pricePaise = s.price * 100;
    const firstRow = rowLabel(rowIndex);

    for (let r = 0; r < s.rows; r++) {
      const label = rowLabel(rowIndex + r);
      for (let n = 1; n <= s.seatsPerRow; n++) {
        seats.push({ event: eventId, section: s.name, rowLabel: label, seatNumber: n, pricePaise });
      }
    }
    rowIndex += s.rows;

    return {
      name: s.name,
      rows: s.rows,
      seatsPerRow: s.seatsPerRow,
      pricePaise,
      firstRow,
      lastRow: rowLabel(rowIndex - 1),
    };
  });

  return {
    seats,
    layout,
    totalSeats: seats.length,
    minPricePaise: Math.min(...layout.map((l) => l.pricePaise)),
  };
}