# Cópia de segurança

As suas anotações ficam só no seu computador, nas pastas `_data`, `posts`, `capas` e `fotos`. O jeito mais simples de
guardar é copiar essas quatro pastas para um lugar seguro de vez em quando.

## Cópia automática no GitHub (opcional)

É preciso ter uma conta no GitHub, o [`gh`](https://cli.github.com) instalado e um repositório **privado** só seu. Na
pasta do projeto:

```bash
gh auth login
git remote rename origin modelo
gh repo create meu-diario-pessoal --private --source . --push
```

Depois, em **Ajustes** e **Cópia de segurança**, dá para fazer uma cópia na hora. No Linux, para fazer uma por dia:

```bash
./copia-automatica.sh ligar      # ao meio-dia, ou assim que o computador ligar
./copia-automatica.sh desligar
```

Antes de enviar, o programa confere se o repositório é privado. Se for público, não envia nada: num repositório público,
qualquer pessoa pode ler textos, rascunhos, comentários e versões antigas.
