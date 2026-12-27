# contact sheet: python3 tools/sheet.py out.jpg columns a.jpg b.jpg ...
import sys; from PIL import Image
out,cols,*fs=sys.argv[1:]; cols=int(cols); W=640; ims=[Image.open(f).convert('RGB') for f in fs]; ims=[i.resize((W,int(i.height*W/i.width))) for i in ims]; H=max(i.height for i in ims); r=(len(ims)+cols-1)//cols
s=Image.new('RGB',(W*cols,H*r))
for k,i in enumerate(ims): s.paste(i,((k%cols)*W,(k//cols)*H))
s.save(out,quality=85)
