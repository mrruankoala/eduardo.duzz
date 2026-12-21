#!/bin/bash
# Requer: cwebp (parte do libwebp)
# Instalação: brew install libwebp (macOS) ou apt-get install webp (Linux)

if ! command -v cwebp >/dev/null 2>&1; then
    echo "Erro: cwebp não encontrado. Instale o libwebp para continuar." >&2
    exit 127
fi

if [[ ! -d ./assets ]]; then
    echo "Erro: diretório ./assets não encontrado." >&2
    exit 1
fi

echo "🖼️ Iniciando otimização de imagens..."

backup_dir=./assets/backup
mkdir -p "$backup_dir" || exit 1

shopt -s nullglob dotglob
failed=0
converted=0

for file in ./assets/*; do
    [[ -f "$file" ]] || continue

    filename=${file##*/}
    case "$filename" in
        *.[Ww][Ee][Bb][Pp]) continue ;;
    esac

    if [[ "$filename" == .* && "$filename" != *.*.* ]]; then
        stem=$filename
    else
        stem=${filename%.*}
    fi
    backup_file="$backup_dir/$filename"
    output_file="./assets/${stem}.webp"

    if [[ -e "$backup_file" ]]; then
        echo "Erro: já existe um backup para '$filename'; arquivo mantido no lugar." >&2
        failed=1
        continue
    fi

    if [[ -e "$output_file" ]]; then
        echo "Erro: '$output_file' já existe; arquivo '$filename' mantido no lugar." >&2
        failed=1
        continue
    fi

    echo "Convertendo '$filename'..."
    if ! mv "$file" "$backup_file"; then
        echo "Erro: não foi possível mover '$filename' para o backup." >&2
        failed=1
        continue
    fi

    if ! cwebp -q 80 "$backup_file" -o "$output_file"; then
        echo "Erro: não foi possível converter '$filename'; original preservado em '$backup_file'." >&2
        rm -f "$output_file"
        failed=1
        continue
    fi

    converted=$((converted + 1))
done

if [[ "$failed" -ne 0 ]]; then
    echo "Concluído com erros. $converted arquivo(s) convertido(s); verifique as mensagens acima." >&2
    exit 1
fi

echo "✅ Conversão concluída: $converted arquivo(s) convertido(s)."
