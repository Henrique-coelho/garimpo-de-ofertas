"""Extrai amostras temporais, assinaturas e fala exclusivamente de arquivos locais."""
import base64
import io
import json
import os
import sys
from pathlib import Path

from PIL import Image, ImageOps, ImageChops, ImageStat
import av

Image.MAX_IMAGE_PIXELS = 24000000


def assinatura(img):
    # dHash horizontal, com RGB médio para evitar agrupar telas lisas de cores diferentes.
    mini = img.convert("L").resize((9, 8))
    pixels = list(mini.getdata())
    bits = "".join("1" if pixels[i] > pixels[i+1] else "0"
                   for i in range(72) if i % 9 < 8)
    return {"hash": f"{int(bits, 2):016x}", "rgb": list(img.resize((1, 1)).getpixel((0, 0))),
            "contraste": round(ImageStat.Stat(mini).stddev[0])}


def jpeg(img):
    img.thumbnail((640, 640))
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=83)
    return base64.b64encode(buf.getvalue()).decode("ascii")


def amostrar(path, completo):
    quadros, cortes = [], []
    duracao = None
    audio = False
    if path.suffix.lower() == ".mp4":
        with av.open(str(path), format="mp4", options={"protocol_whitelist": "file"}) as media:
            video = media.streams.video[0]
            video.thread_count = 2
            w, h = video.width, video.height
            if w*h > 10000000 or not media.duration:
                raise ValueError("Vídeo sem duração ou grande demais")
            duracao = round(media.duration / av.time_base, 2)
            audio = bool(media.streams.audio)
            fim = min(120, duracao)
            if fim <= 0:
                raise ValueError("Vídeo sem duração")
            metas = sorted(set([0, min(1.5, fim*.2), min(2.9, fim*.4), fim*.56, fim*.91]))
            anterior, proximo = None, 0
            for frame in media.decode(video):
                tempo = float(frame.time or 0)
                if tempo > fim:
                    break
                if tempo < proximo and (not metas or tempo < metas[0]):
                    continue
                if metas and tempo >= metas[0]:
                    metas.pop(0)
                    quadros.append((round(tempo, 2), frame.to_image().convert("RGB")))
                if completo:
                    atual = frame.reformat(width=48, height=32, format="rgb24").to_image().convert("L")
                    if anterior is not None and ImageStat.Stat(ImageChops.difference(atual, anterior)).mean[0] > 43:
                        cortes.append(round(tempo, 2))
                    anterior = atual
                elif not metas:
                    break
                proximo = tempo + (0.24 if completo else fim)
    else:
        with path.open("rb") as f:
            avif = f.read(12)[4:] == b"ftypavif"
        if avif:
            with av.open(str(path), format="mp4", options={"protocol_whitelist": "file"}) as media:
                img = next(media.decode(video=0)).to_image().convert("RGB")
        else:
            with Image.open(path, formats=["JPEG", "PNG", "WEBP"]) as im:
                img = ImageOps.exif_transpose(im).convert("RGB")
        w, h = img.size
        quadros.append((0, img))
    if not quadros:
        raise ValueError("Sem quadros decodificáveis")
    return dict(largura=w, altura=h, duracao=duracao, audio=audio, cortes=cortes,
                quadros=[dict(t=t, **assinatura(img), **({"jpg": jpeg(img)} if completo else {}))
                         for t, img in quadros])


def transcrever(path):
    # Entrega ao Whisper somente os primeiros 120 s. Não baixa pesos automaticamente.
    from faster_whisper import WhisperModel
    import numpy as np
    modelo = os.getenv("GARIMPO_WHISPER", "mobiuslabsgmbh/faster-whisper-large-v3-turbo")
    amostras = []
    with av.open(str(path), format="mp4", options={"protocol_whitelist": "file"}) as media:
        res = av.AudioResampler(format="s16", layout="mono", rate=16000)
        for frame in media.decode(audio=0):
            if (frame.time or 0) >= 120:
                break
            amostras.extend(x.to_ndarray().flatten() for x in res.resample(frame))
    if not amostras:
        return []
    audio = np.concatenate(amostras)[:1920000].astype(np.float32) / 32768
    motor = WhisperModel(modelo, device="cpu", compute_type="int8", cpu_threads=4,
                         local_files_only=True)
    # Alguns caches v3 não incluem preprocessor_config.json e usam 80 bandas por engano.
    if motor.model.n_mels != motor.feature_extractor.mel_filters.shape[0]:
        from faster_whisper.feature_extractor import FeatureExtractor
        motor.feature_extractor = FeatureExtractor(feature_size=motor.model.n_mels)
    segmentos, _ = motor.transcribe(audio, language="pt", beam_size=1, vad_filter=True,
                                    condition_on_previous_text=False)
    return [dict(t=round(x.start, 2), fim=round(x.end, 2), texto=x.text.strip()) for x in segmentos]


def analisar(item):
    path = Path(item["arquivo"])
    info = amostrar(path, item["completo"])
    if item.get("voz") and info["audio"]:
        try:
            info["fala"] = transcrever(path)
        except Exception as e:
            info["aviso"] = "Transcrição indisponível. Confira Faster Whisper e o modelo local. " + type(e).__name__
    if item["completo"] and len(info["quadros"]) > 1:
        # Uma prancha mantém a sequência sem multiplicar o contexto visual.
        vertical = info["altura"] >= info["largura"]
        cols, w, h = (3, 352, 512) if vertical else (2, 544, 316)
        painel = Image.new("RGB", (cols*w, ((len(info["quadros"])+cols-1)//cols)*h), "#222222")
        for i, q in enumerate(info["quadros"]):
            img = Image.open(io.BytesIO(base64.b64decode(q["jpg"])))
            img.thumbnail((w-4, h-4))
            painel.paste(img, ((i%cols)*w + (w-img.width)//2, (i//cols)*h + (h-img.height)//2))
        buf = io.BytesIO()
        painel.save(buf, "JPEG", quality=87)
        info["painel"] = base64.b64encode(buf.getvalue()).decode("ascii")
    return info


if __name__ == "__main__":
    for entrada in sys.stdin.buffer:
        try:
            print(json.dumps(analisar(json.loads(entrada))), flush=True)
        except Exception as e:
            print(json.dumps({"erro": "Falha ao ler mídia local (" + type(e).__name__ + ")"}), flush=True)
