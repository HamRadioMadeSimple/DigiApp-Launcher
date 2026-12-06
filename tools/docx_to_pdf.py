"""Open a .docx in LibreOffice, refresh its contents list (and other indexes/fields), save it as PDF.
Usage: python3 tools/docx_to_pdf.py docs/DigiApp-Launcher-Guide.docx docs/DigiApp-Launcher-Guide.pdf
Needs LibreOffice and its Python bridge (Linux: sudo apt install libreoffice-writer python3-uno).
A plain "soffice --convert-to pdf" leaves the Guide's contents list empty; this updates it first.
"""
import os
import subprocess
import sys
import time

import uno
from com.sun.star.beans import PropertyValue


def prop(name, value):
    p = PropertyValue()
    p.Name, p.Value = name, value
    return p


src, dst = (os.path.abspath(a) for a in sys.argv[1:3])
port = 2002
office = subprocess.Popen(['soffice', '--headless', '--invisible', '--norestore', '--nologo',
                           '-env:UserInstallation=file:///tmp/lo_toc_profile',
                           '--accept=socket,host=localhost,port=%d;urp;' % port],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    local = uno.getComponentContext()
    resolver = local.ServiceManager.createInstanceWithContext('com.sun.star.bridge.UnoUrlResolver', local)
    for _ in range(60):
        try:
            ctx = resolver.resolve('uno:socket,host=localhost,port=%d;urp;StarOffice.ComponentContext' % port)
            break
        except Exception:
            time.sleep(0.5)
    else:
        sys.exit('LibreOffice did not start')
    desktop = ctx.ServiceManager.createInstanceWithContext('com.sun.star.frame.Desktop', ctx)
    doc = desktop.loadComponentFromURL(uno.systemPathToFileUrl(src), '_blank', 0, (prop('Hidden', True),))
    for _ in range(2):                      # twice: page numbers can shift once the list is filled in
        idx = doc.getDocumentIndexes()
        for i in range(idx.getCount()):
            idx.getByIndex(i).update()
        doc.getTextFields().refresh()
    doc.storeToURL(uno.systemPathToFileUrl(dst), (prop('FilterName', 'writer_pdf_Export'),))
    doc.close(True)
    print('wrote', dst)
finally:
    office.terminate()
