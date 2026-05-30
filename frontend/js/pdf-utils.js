function hideInteractiveElements(root) {
  if (!root) return;
  root.querySelectorAll('button, a, input, select, textarea').forEach(el => {
    el.style.display = 'none';
  });
}

function downloadElementPdf(rootElement, filename) {
  if (!rootElement || !window.jspdf || !window.html2canvas) {
    console.error('PDF export requires jsPDF and html2canvas.');
    return;
  }

  const clone = rootElement.cloneNode(true);
  clone.style.position = 'fixed';
  clone.style.left = '-9999px';
  clone.style.top = '0';
  clone.style.width = '1080px';
  clone.style.padding = '20px';
  clone.style.backgroundColor = '#ffffff';
  hideInteractiveElements(clone);

  document.body.appendChild(clone);

  return html2canvas(clone, {
    scale: 2,
    backgroundColor: '#ffffff',
    useCORS: true,
    allowTaint: true
  }).then(canvas => {
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait' });
    const margin = 40;
    const pageWidth = pdf.internal.pageSize.getWidth() - margin * 2;
    const imageHeight = (canvas.height * pageWidth) / canvas.width;
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', margin, margin, pageWidth, imageHeight);
    pdf.save(filename);
  }).catch(error => {
    console.error('PDF export failed:', error);
  }).finally(() => {
    clone.remove();
  });
}

function downloadHtmlStringPdf(htmlString, filename) {
  if (!window.jspdf || !window.html2canvas) {
    console.error('PDF export requires jsPDF and html2canvas.');
    return;
  }

  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-9999px';
  wrapper.style.top = '0';
  wrapper.style.width = '1080px';
  wrapper.style.padding = '20px';
  wrapper.style.backgroundColor = '#ffffff';
  wrapper.innerHTML = htmlString;
  document.body.appendChild(wrapper);
  hideInteractiveElements(wrapper);

  return html2canvas(wrapper, {
    scale: 2,
    backgroundColor: '#ffffff',
    useCORS: true,
    allowTaint: true
  }).then(canvas => {
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait' });
    const margin = 40;
    const pageWidth = pdf.internal.pageSize.getWidth() - margin * 2;
    const imageHeight = (canvas.height * pageWidth) / canvas.width;
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', margin, margin, pageWidth, imageHeight);
    pdf.save(filename);
  }).catch(error => {
    console.error('PDF export failed:', error);
  }).finally(() => {
    wrapper.remove();
  });
}

window.downloadElementPdf = downloadElementPdf;
window.downloadHtmlStringPdf = downloadHtmlStringPdf;
