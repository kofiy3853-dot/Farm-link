from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.text import WD_ALIGN_PARAGRAPH
import re, pathlib

root = pathlib.Path(r"C:\Users\Mada's PC\OneDrive\Desktop\New folder (5)\FarmLink\docs\coursework")
md = (root / "report.md").read_text(encoding="utf-8")

doc = Document()

def set_run_font(run, size=11, bold=False, italic=False, color=None, name='Times New Roman'):
    run.font.name = name
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    if color:
        run.font.color.rgb = color

# basic styles
style = doc.styles['Normal']
style.font.name = 'Times New Roman'
style.font.size = Pt(12)
pf = style.paragraph_format
pf.line_spacing = 1.5
pf.space_after = Pt(6)

def add_md_runs(paragraph, text, size=12, base_bold=False, base_italic=False):
    # handle **bold**, *italic*, `code`, [text](url)
    pattern = re.compile(r"(\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`|\[(.+?)\]\((.+?)\))")
    pos = 0
    for m in pattern.finditer(text):
        if m.start() > pos:
            run = paragraph.add_run(text[pos:m.start()])
            set_run_font(run, size=size, bold=base_bold, italic=base_italic)
        if m.group(2):
            run = paragraph.add_run(m.group(2)); set_run_font(run, size=size, bold=True, italic=base_italic)
        elif m.group(3):
            run = paragraph.add_run(m.group(3)); set_run_font(run, size=size, bold=base_bold, italic=True)
        elif m.group(4):
            run = paragraph.add_run(m.group(4)); set_run_font(run, size=size, bold=base_bold, italic=base_italic, name='Consolas')
        elif m.group(5):
            run = paragraph.add_run(m.group(5)); set_run_font(run, size=size, bold=base_bold, italic=base_italic, color=RGBColor(0x05,0x63,0xC1))
            run2 = paragraph.add_run(f" ({m.group(6)})"); set_run_font(run2, size=size-1, base_bold=base_bold, italic=base_italic)
        pos = m.end()
    if pos < len(text):
        run = paragraph.add_run(text[pos:])
        set_run_font(run, size=size, bold=base_bold, italic=base_italic)

def add_paragraph_text(text, style='Normal', size=12, bold=False, italic=False, align=None, indent=None, space_before=None, space_after=None):
    p = doc.add_paragraph(style=style)
    if align:
        p.alignment = align
    if indent is not None:
        p.paragraph_format.left_indent = Inches(indent)
    if space_before is not None:
        p.paragraph_format.space_before = Pt(space_before)
    if space_after is not None:
        p.paragraph_format.space_after = Pt(space_after)
    add_md_runs(p, text, size=size, base_bold=bold, base_italic=italic)
    return p

def add_heading_text(text, level=1):
    sizes = {0: 16, 1: 16, 2: 14, 3: 12, 4: 12}
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(4)
    run = p.add_run(text)
    set_run_font(run, size=sizes.get(level, 12), bold=True)
    return p

def add_table(lines):
    # parse markdown table
    rows = []
    for line in lines:
        line = line.strip()
        if not line.startswith('|'): continue
        cells = [c.strip() for c in line.strip('|').split('|')]
        # skip separator
        if all(set(c) <= set('-: ') for c in cells):
            continue
        rows.append(cells)
    if not rows: return
    cols = max(len(r) for r in rows)
    table = doc.add_table(rows=len(rows), cols=cols)
    table.style = 'Light List Accent 1'
    for i, row in enumerate(rows):
        for j in range(cols):
            cell = table.cell(i, j)
            cell.text = ''
            p = cell.paragraphs[0]
            txt = row[j] if j < len(row) else ''
            add_md_runs(p, txt, size=10, base_bold=(i==0))
    doc.add_paragraph() # spacing

def add_code_block(lines):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Inches(0.3)
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(2)
    run = p.add_run('\n'.join(lines))
    set_run_font(run, size=9, name='Consolas')

lines = md.splitlines()
i = 0
in_code = False
code_lines = []
in_table = False
table_lines = []

def flush_table():
    global in_table, table_lines
    if in_table and table_lines:
        add_table(table_lines)
    in_table = False
    table_lines = []

while i < len(lines):
    line = lines[i]
    if line.strip().startswith('```'):
        if in_code:
            add_code_block(code_lines)
            code_lines = []
            in_code = False
        else:
            flush_table()
            in_code = True
        i += 1; continue
    if in_code:
        code_lines.append(line)
        i += 1; continue

    if line.strip().startswith('|'):
        in_table = True
        table_lines.append(line)
        i += 1; continue
    else:
        flush_table()

    stripped = line.strip()
    if not stripped:
        i += 1; continue
    if stripped == '---':
        doc.add_paragraph('_' * 78)
        i += 1; continue
    if stripped.startswith('# '):
        add_heading_text(stripped[2:].strip(), 0)
    elif stripped.startswith('## '):
        add_heading_text(stripped[3:].strip(), 1)
    elif stripped.startswith('### '):
        add_heading_text(stripped[4:].strip(), 2)
    elif stripped.startswith('#### '):
        add_heading_text(stripped[5:].strip(), 3)
    elif stripped.startswith('- ') or stripped.startswith('* '):
        add_paragraph_text(stripped[2:].strip(), style='List Bullet', size=11)
    elif re.match(r'^\d+\.\s', stripped):
        text = re.sub(r'^\d+\.\s+', '', stripped)
        add_paragraph_text(text, style='List Number', size=11)
    elif stripped.startswith('> '):
        add_paragraph_text(stripped[2:].strip(), size=11, italic=True, indent=0.3)
    else:
        add_paragraph_text(stripped, size=12)
    i += 1

flush_table()

out = root / 'FarmLink-BTECH-Project-Report.docx'
doc.save(out)
print('saved', out)
print('size', out.stat().st_size)
