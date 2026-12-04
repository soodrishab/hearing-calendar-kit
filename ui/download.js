export function downloadIcs(text) {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
    const link = document.createElement('a');
    try {
        link.href = url;
        link.download = 'hearing-calendar.ics';
        document.body.append(link);
        link.click();
    }
    finally {
        link.remove();
        // Allow the browser time to consume the Blob URL before releasing it.
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
}
