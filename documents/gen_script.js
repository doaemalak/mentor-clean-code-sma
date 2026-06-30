const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, PageNumber, LevelFormat
} = require('docx');
const fs = require('fs');

const ORANGE = "C55A11";
const DARK = "1A1A1A";
const GRAY = "555555";
const LIGHT_ORANGE = "FCE4D6";
const ACCENT = "2E75B6";

function section(title, time, color) {
  return new Paragraph({
    children: [
      new TextRun({ text: `[ ${title} `, bold: true, size: 26, font: "Arial", color: color || ORANGE }),
      new TextRun({ text: `— ${time} ]`, size: 24, italics: true, font: "Arial", color: GRAY }),
    ],
    border: {
      left: { style: BorderStyle.SINGLE, size: 12, color: color || ORANGE, space: 8 },
      bottom: { style: BorderStyle.SINGLE, size: 2, color: "DDDDDD", space: 1 },
    },
    spacing: { before: 360, after: 200 },
    indent: { left: 200 },
    shading: { fill: LIGHT_ORANGE, type: ShadingType.CLEAR },
    run: { size: 26, font: "Arial" },
  });
}

function stage(text) {
  return new Paragraph({
    children: [new TextRun({ text, italics: true, color: GRAY, size: 20, font: "Arial" })],
    spacing: { after: 100 },
    indent: { left: 400 },
  });
}

function speech(text) {
  return new Paragraph({
    children: [new TextRun({ text: `« ${text} »`, size: 23, font: "Arial", color: DARK })],
    spacing: { after: 180 },
    indent: { left: 360 },
    border: { left: { style: BorderStyle.SINGLE, size: 4, color: ACCENT, space: 6 } },
  });
}

function speechRaw(runs) {
  return new Paragraph({
    children: runs,
    spacing: { after: 180 },
    indent: { left: 360 },
    border: { left: { style: BorderStyle.SINGLE, size: 4, color: ACCENT, space: 6 } },
  });
}

function p(text, opts = {}) {
  return new Paragraph({
    children: [new TextRun({ text, size: 22, font: "Arial", ...opts })],
    spacing: { after: 140 },
  });
}

function note(text) {
  return new Paragraph({
    children: [new TextRun({ text: `★  ${text}`, size: 20, font: "Arial", color: "888888", italics: true })],
    spacing: { after: 100 },
    indent: { left: 360 },
  });
}

function separator() {
  return new Paragraph({
    border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "DDDDDD", space: 1 } },
    spacing: { after: 120 },
    children: [],
  });
}

const doc = new Document({
  numbering: {
    config: [
      {
        reference: "bullets",
        levels: [{
          level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 900, hanging: 360 } } }
        }]
      },
    ]
  },
  styles: {
    default: { document: { run: { font: "Arial", size: 22 } } },
    paragraphStyles: [
      {
        id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 36, bold: true, font: "Arial", color: ORANGE },
        paragraph: { spacing: { before: 400, after: 160 }, outlineLevel: 0 }
      },
    ]
  },
  sections: [{
    properties: {
      page: {
        size: { width: 11906, height: 16838 },
        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }
      }
    },
    headers: {
      default: new Header({
        children: [new Paragraph({
          children: [
            new TextRun({ text: "Script Oral — Soutenance  |  ", size: 18, font: "Arial", color: "888888" }),
            new TextRun({ text: "Système Multi-Agents pour l'Enseignement du Clean Code Java", size: 18, bold: true, font: "Arial", color: ORANGE }),
          ],
          border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: ORANGE, space: 1 } },
        })]
      })
    },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          children: [
            new TextRun({ text: "Durée estimée : 5 minutes  |  Ton : Professionnel, Dynamique, Pédagogique  |  Page ", size: 18, font: "Arial", color: "AAAAAA" }),
            new TextRun({ children: [PageNumber.CURRENT], size: 18, font: "Arial", color: "AAAAAA" }),
          ],
          alignment: AlignmentType.CENTER,
        })]
      })
    },
    children: [

      // ===== PAGE DE TITRE =====
      new Paragraph({ spacing: { after: 400 }, children: [] }),
      new Paragraph({
        children: [new TextRun({ text: "SCRIPT ORAL", size: 52, bold: true, font: "Arial", color: ORANGE })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 160 },
      }),
      new Paragraph({
        children: [new TextRun({ text: "Soutenance de Projet", size: 32, bold: true, font: "Arial", color: DARK })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 160 },
      }),
      new Paragraph({
        children: [new TextRun({ text: "Système Multi-Agents pour l'Enseignement du Clean Code Java", size: 26, italics: true, font: "Arial", color: GRAY })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 320 },
      }),

      // Infos-clés
      new Table({
        width: { size: 9026, type: WidthType.DXA },
        columnWidths: [3008, 3009, 3009],
        rows: [
          new TableRow({
            children: [
              ["Durée totale", "~5 minutes"],
              ["Ton", "Professionnel & Dynamique"],
              ["Public", "Jury / Enseignants"],
            ].map(([label, val]) => new TableCell({
              borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" }, left: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" }, right: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" } },
              width: { size: 3008, type: WidthType.DXA },
              shading: { fill: LIGHT_ORANGE, type: ShadingType.CLEAR },
              margins: { top: 100, bottom: 100, left: 150, right: 150 },
              children: [
                new Paragraph({ children: [new TextRun({ text: label, bold: true, size: 20, font: "Arial", color: ORANGE })], alignment: AlignmentType.CENTER }),
                new Paragraph({ children: [new TextRun({ text: val, size: 20, font: "Arial" })], alignment: AlignmentType.CENTER }),
              ]
            }))
          })
        ]
      }),

      new Paragraph({ spacing: { after: 300 }, children: [] }),
      separator(),
      new Paragraph({ spacing: { after: 200 }, children: [] }),

      // ===== SECTION 1 — ACCROCHE =====
      section("ACCROCHE", "~45 secondes"),
      stage("Regarder le jury, ton assuré et posé."),
      speech("Imaginez : vous êtes étudiant, il est 23h, vous venez de finir votre TP de Java. Le code fonctionne — les tests passent."),
      speech("Mais votre professeur, le lendemain, vous rend votre copie avec des commentaires comme : 'Nommage illisible', 'Fonction trop longue', 'Violation du principe de responsabilité unique'."),
      speech("Vous avez produit du code fonctionnel. Mais pas du bon code."),
      stage("Marquer une pause — laisser résonner."),
      speech("Ce problème, chaque enseignant en informatique le connaît. Et corriger manuellement des dizaines de TPs pour des questions de qualité de code, c'est un travail titanesque — répétitif, chronophage, et difficile à personnaliser pour chaque étudiant."),
      speechRaw([
        new TextRun({ text: "Notre projet apporte une ", size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: "réponse concrète", bold: true, size: 23, font: "Arial", color: ORANGE }),
        new TextRun({ text: " à ce problème. »", size: 23, font: "Arial", color: DARK }),
      ]),
      separator(),

      // ===== SECTION 2 — SOLUTION =====
      section("LA SOLUTION", "~1 minute"),
      stage("Désigner le schéma de l'architecture si disponible à l'écran."),
      speechRaw([
        new TextRun({ text: "« Nous avons conçu un ", size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: "système multi-agents IA", bold: true, size: 23, font: "Arial", color: ACCENT }),
        new TextRun({ text: " — entièrement local, sans API externe — capable d'analyser du code Java et de jouer le rôle d'un mentor expert. »", size: 23, font: "Arial", color: DARK }),
      ]),
      speech("Ce système repose sur trois technologies complémentaires :"),

      new Paragraph({ numbering: { reference: "bullets", level: 0 }, children: [new TextRun({ text: "n8n, ", bold: true, size: 22, font: "Arial", color: ACCENT }), new TextRun({ text: "notre chef d'orchestre, qui coordonne tous les flux de traitement,", size: 22, font: "Arial" })], spacing: { after: 100 } }),
      new Paragraph({ numbering: { reference: "bullets", level: 0 }, children: [new TextRun({ text: "Ollama, ", bold: true, size: 22, font: "Arial", color: ACCENT }), new TextRun({ text: "qui fait tourner des modèles de langage directement sur notre machine — zéro dépendance cloud, zéro fuite de données,", size: 22, font: "Arial" })], spacing: { after: 100 } }),
      new Paragraph({ numbering: { reference: "bullets", level: 0 }, children: [new TextRun({ text: "Et Qdrant, ", bold: true, size: 22, font: "Arial", color: ACCENT }), new TextRun({ text: "une base vectorielle qui stocke l'intégralité du livre ", size: 22, font: "Arial" }), new TextRun({ text: "Clean Code", italics: true, size: 22, font: "Arial" }), new TextRun({ text: " de Robert C. Martin sous forme de mémoire interrogeable.", size: 22, font: "Arial" })], spacing: { after: 100 } }),

      new Paragraph({ spacing: { after: 120 }, children: [] }),
      speech("Résultat : un système qui répond en quelques secondes, disponible 24h/24, et qui connaît les bonnes pratiques industrielles sur le bout des doigts."),
      separator(),

      // ===== SECTION 3 — DEMONSTRATION =====
      section("LA DÉMONSTRATION", "~2 minutes"),
      stage("Décrire le flux pas à pas — idéalement avec démo live ou capture d'écran du workflow n8n."),
      speech("Voici comment ça fonctionne concrètement."),

      new Paragraph({
        children: [new TextRun({ text: "Étape 1 — La soumission.", bold: true, size: 22, font: "Arial", color: ORANGE })],
        spacing: { before: 200, after: 80 },
      }),
      speech("L'étudiant envoie son code Java via une simple requête HTTP. Notre Webhook n8n le reçoit et déclenche l'ensemble du pipeline de traitement."),

      new Paragraph({
        children: [new TextRun({ text: "Étape 2 — L'Agent Clean Coder.", bold: true, size: 22, font: "Arial", color: ORANGE })],
        spacing: { before: 180, after: 80 },
      }),
      speechRaw([
        new TextRun({ text: "« Le premier agent analyse le code avec un œil d'expert. Il identifie chaque violation : une variable nommée ", size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: "x", italics: true, size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: " au lieu de ", size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: "studentScore", italics: true, size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: ", une méthode de 80 lignes qui fait trois choses à la fois, un commentaire qui dit ", size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: "ce que", italics: true, size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: " le code fait au lieu d'expliquer ", size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: "pourquoi", italics: true, size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: ". Il produit une liste de corrections factuelles, précises, immédiatement actionnables. »", size: 23, font: "Arial", color: DARK }),
      ]),

      new Paragraph({
        children: [new TextRun({ text: "Étape 3 — L'enrichissement RAG.", bold: true, size: 22, font: "Arial", color: ORANGE })],
        spacing: { before: 180, after: 80 },
      }),
      speechRaw([
        new TextRun({ text: "« En parallèle, le système interroge notre base Qdrant pour retrouver les passages du livre ", size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: "Clean Code", italics: true, size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: " les plus pertinents. Si le code viole le principe de responsabilité unique, l'agent cite le chapitre correspondant de Martin. Ce n'est plus une opinion — c'est une ", size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: "référence d'autorité. »", bold: true, size: 23, font: "Arial", color: DARK }),
      ]),

      new Paragraph({
        children: [new TextRun({ text: "Étape 4 — L'Agent Mentor.", bold: true, size: 22, font: "Arial", color: ORANGE })],
        spacing: { before: 180, after: 80 },
      }),
      speechRaw([
        new TextRun({ text: "« Et c'est là que réside notre ", size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: "innovation pédagogique centrale", bold: true, size: 23, font: "Arial", color: ACCENT }),
        new TextRun({ text: ". Le deuxième agent ne donne pas les réponses. Il pose des ", size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: "questions. »", italics: true, bold: true, size: 23, font: "Arial", color: DARK }),
      ]),

      stage("Citer quelques exemples de questions, avec un débit plus lent pour l'effet :"),
      new Paragraph({
        children: [new TextRun({ text: "« Pourquoi avoir mis cette logique dans la même méthode que l'affichage ? »", italics: true, size: 22, font: "Arial", color: "333333" })],
        indent: { left: 720 },
        spacing: { after: 100 },
      }),
      new Paragraph({
        children: [new TextRun({ text: "« Que se passerait-il si tu devais modifier uniquement le calcul demain ? »", italics: true, size: 22, font: "Arial", color: "333333" })],
        indent: { left: 720 },
        spacing: { after: 160 },
      }),
      speech("Cette approche socratique n'est pas accidentelle — elle force l'étudiant à réfléchir, à comprendre, plutôt que de simplement copier une correction."),

      new Paragraph({
        children: [new TextRun({ text: "Étape 5 — La réponse.", bold: true, size: 22, font: "Arial", color: ORANGE })],
        spacing: { before: 180, after: 80 },
      }),
      speech("En quelques secondes, l'étudiant reçoit un feedback structuré : les violations identifiées, les questions qui l'orientent, et les références au livre pour aller plus loin."),
      separator(),

      // ===== SECTION 4 — DEFIS =====
      section("LES DÉFIS TECHNIQUES", "~45 secondes", ACCENT),
      stage("Ton plus technique — montrer la maîtrise."),
      speech("Ce projet nous a confrontés à plusieurs défis concrets."),

      new Paragraph({ children: [new TextRun({ text: "Premier défi : la fuite de rôle.", bold: true, size: 22, font: "Arial", color: ACCENT })], spacing: { before: 160, after: 80 } }),
      speech("Sans contraintes explicites, l'agent correcteur se mettait à faire de la pédagogie, et le mentor se mettait à corriger. Nous avons résolu ça par des prompts systèmes très stricts, avec des interdictions explicites, et un format de sortie JSON normalisé."),

      new Paragraph({ children: [new TextRun({ text: "Deuxième défi : la qualité des embeddings locaux.", bold: true, size: 22, font: "Arial", color: ACCENT })], spacing: { before: 160, after: 80 } }),
      speechRaw([
        new TextRun({ text: "« Les modèles d'embeddings Ollama sont plus légers que les solutions cloud. Nous avons sélectionné le modèle ", size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: "nomic-embed-text", size: 22, font: "Courier New", color: "555555" }),
        new TextRun({ text: " et optimisé notre stratégie de découpage du texte pour maximiser la pertinence des extraits RAG retrouvés. »", size: 23, font: "Arial", color: DARK }),
      ]),
      separator(),

      // ===== SECTION 5 — CONCLUSION =====
      section("CONCLUSION", "~30 secondes", "1F7820"),
      stage("Regarder le jury. Ton convaincu, rythme posé. Dernier message fort."),
      speechRaw([
        new TextRun({ text: "« Ce projet démontre qu'il est aujourd'hui possible de déployer un mentor pédagogique IA ", size: 23, font: "Arial", color: DARK }),
        new TextRun({ text: "souverain", bold: true, size: 23, font: "Arial", color: "1F7820" }),
        new TextRun({ text: " — sans dépendance à des services externes, sans risque pour les données des étudiants — et ancré dans les références de l'industrie. »", size: 23, font: "Arial", color: DARK }),
      ]),
      speech("Au-delà de la technique, c'est une vision pédagogique que nous défendons : un outil qui ne remplace pas l'enseignant, mais qui libère son temps pour l'essentiel — le dialogue humain — pendant que la machine s'occupe des corrections répétitives."),
      new Paragraph({
        children: [new TextRun({ text: "Je vous remercie, et nous sommes disponibles pour vos questions. »", bold: true, size: 23, font: "Arial", color: DARK })],
        spacing: { after: 180, before: 120 },
        indent: { left: 360 },
        border: { left: { style: BorderStyle.SINGLE, size: 4, color: "1F7820", space: 6 } },
      }),
      separator(),

      // ===== NOTES DE PRESENTATION =====
      new Paragraph({ spacing: { after: 120 }, children: [] }),
      new Paragraph({
        children: [new TextRun({ text: "Notes de présentation", bold: true, size: 22, font: "Arial", color: GRAY })],
        spacing: { after: 100 },
      }),
      note("Durée totale estimée : 4min45 à 5min15 selon le débit de parole"),
      note("Prévoir une démo live ou des captures d'écran du workflow n8n pour l'étape démonstration"),
      note("Les questions entre guillemets (étape Mentor) peuvent être lues lentement pour l'effet pédagogique"),
      note("Adapter si une démonstration en direct est prévue : retirer la description orale et montrer directement"),
    ]
  }]
});

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync("C:/Users/douae/projet_SMA/documents/Script_Oral_Soutenance_SMA.docx", buf);
  console.log("Script_Oral_Soutenance_SMA.docx created");
});
