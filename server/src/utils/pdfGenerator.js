const PDFDocument = require('pdfkit');

/**
 * Generate a PDF document for an itinerary / booking
 * Returns a Promise that resolves to a Buffer
 */
function generateItineraryPDF(itineraryData) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers = [];

      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', (err) => reject(err));

      // Header Banner
      doc.rect(0, 0, 595.28, 90).fill('#2563EB');
      doc.fillColor('#FFFFFF')
        .fontSize(24)
        .font('Helvetica-Bold')
        .text('TripMate', 40, 25);

      doc.fontSize(12)
        .font('Helvetica')
        .text('Smart Travel Planning & Booking System', 40, 55);

      if (itineraryData.bookingRef) {
        doc.fontSize(14)
          .font('Helvetica-Bold')
          .text(`Booking Ref: ${itineraryData.bookingRef}`, 380, 30, { align: 'right' });
      }

      doc.moveDown(3);
      doc.fillColor('#1F2937');

      // Title & Overview
      doc.fontSize(18)
        .font('Helvetica-Bold')
        .text(itineraryData.title || 'Trip Itinerary', 40, 110);

      doc.fontSize(10)
        .font('Helvetica')
        .fillColor('#4B5563')
        .text(`Generated on: ${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}`, 40, 135);

      // Summary Box
      doc.rect(40, 155, 515, 60).fillAndStroke('#F3F4F6', '#E5E7EB');
      doc.fillColor('#111827').fontSize(10).font('Helvetica-Bold');
      doc.text(`Destination: ${itineraryData.destination || 'Custom Destination'}`, 50, 165);
      doc.text(`Travel Type: ${itineraryData.travelType || 'Solo'}`, 220, 165);
      doc.text(`Duration: ${itineraryData.days?.length || 1} Days`, 380, 165);

      doc.font('Helvetica').fillColor('#374151');
      doc.text(`Total Estimated Cost: Rs. ${(itineraryData.totalCost || itineraryData.estimatedTotalCost || 0).toLocaleString('en-IN')}`, 50, 185);
      if (itineraryData.groupSize && itineraryData.groupSize > 1) {
        doc.text(`Group Size: ${itineraryData.groupSize} Travelers`, 220, 185);
        const perPerson = Math.round((itineraryData.totalCost || itineraryData.estimatedTotalCost || 0) / itineraryData.groupSize);
        doc.text(`Est. per person: Rs. ${perPerson.toLocaleString('en-IN')}`, 380, 185);
      }

      let yPos = 230;

      // Days Section
      const days = itineraryData.days || [];
      days.forEach((day, index) => {
        if (yPos > 680) {
          doc.addPage();
          yPos = 40;
        }

        // Day Header
        doc.rect(40, yPos, 515, 24).fill('#DBEAFE');
        doc.fillColor('#1E40AF').fontSize(11).font('Helvetica-Bold');
        doc.text(`Day ${day.dayNumber || index + 1}: ${day.title || `Day ${index + 1}`}`, 48, yPos + 6);
        yPos += 30;

        // Logistics line
        doc.fillColor('#374151').fontSize(9).font('Helvetica');
        let logistics = '';
        if (day.stay) logistics += `Stay: ${day.stay}   |   `;
        if (day.transport) logistics += `Transit: ${day.transport}   |   `;
        if (day.dayCost) logistics += `Est. Day Cost: Rs. ${day.dayCost.toLocaleString('en-IN')}`;
        doc.text(logistics, 48, yPos);
        yPos += 16;

        // Activities
        const activities = Array.isArray(day.activities) ? day.activities : [];
        activities.forEach((act) => {
          if (yPos > 720) {
            doc.addPage();
            yPos = 40;
          }

          const actTime = act.time || 'Activity';
          const actTitle = act.title || act.name || 'Sightseeing';
          const actCost = act.estimatedCost ? ` (Rs. ${act.estimatedCost.toLocaleString('en-IN')})` : '';

          doc.fillColor('#1F2937').fontSize(9).font('Helvetica-Bold');
          doc.text(`• [${actTime}] ${actTitle}${actCost}`, 56, yPos);
          yPos += 13;

          if (act.description) {
            doc.fillColor('#6B7280').fontSize(8).font('Helvetica');
            doc.text(act.description, 66, yPos, { width: 480 });
            yPos += 15;
          }
        });

        yPos += 12;
      });

      // Footer notice
      if (yPos > 740) {
        doc.addPage();
        yPos = 40;
      }
      doc.moveDown();
      doc.fontSize(8).fillColor('#9CA3AF').text(
        'Note: All costs indicated are estimates for planning purposes. TripMate (c) 2026. Happy Travels!',
        40,
        780,
        { align: 'center', width: 515 }
      );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { generateItineraryPDF };
