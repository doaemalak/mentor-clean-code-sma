const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, PageNumber, LevelFormat, ExternalHyperlink
} = require('docx');
const fs = require('fs');

const BLUE = "1F4E79";
const LIGHT_BLUE = "D6E4F0";
const MEDIUM_BLUE = "2E75B6";
const GRAY_BG = "F2F2F2";

const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const borders = { top: border, bottom: border, left: border, right: border };

function h(level, text, color) {
  const sizes = { 1: 36, 2: 28, 3: 24 };
  const headingLevels = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3 };
  return new Paragraph({
    heading: headingLevels[level],
    children: [new TextRun({ text, bold: true, size: sizes[level], color: color || BLUE, font: "Arial" })],
    spacing: { before: level === 1 ? 400 : 240, after: 160 },
  });
}

function p(text, opts = {}) {
  return new Paragraph({
    children: [new TextRun({ text, size: 22, font: "Arial", ...opts })],
    spacing: { after: 160 },
    alignment: opts.center ? AlignmentType.CENTER : AlignmentType.LEFT,
  });
}

function italic(text) {
  return new Paragraph({
    children: [new TextRun({ text, italics: true, size: 22, font: "Arial" })],
    spacing: { after: 160 },
  });
}

function bold(text) {
  return new TextRun({ text, bold: true, size: 22, font: "Arial" });
}

function bullet(items) {
  return items.map(item => new Paragraph({
    numbering: { reference: "bullets", level: 0 },
    children: Array.isArray(item)
      ? item
      : [new TextRun({ text: item, size: 22, font: "Arial" })],
    spacing: { after: 100 },
  }));
}

function numbered(items) {
  return items.map(item => new Paragraph({
    numbering: { reference: "numbers", level: 0 },
    children: Array.isArray(item)
      ? item
      : [new TextRun({ text: item, size: 22, font: "Arial" })],
    spacing: { after: 100 },
  }));
}

function separator() {
  return new Paragraph({
    border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: MEDIUM_BLUE, space: 1 } },
    spacing: { after: 200 },
    children: [],
  });
}

function note(text) {
  return new Paragraph({
    children: [new TextRun({ text, italics: true, color: "555555", size: 20, font: "Arial" })],
    spacing: { after: 120 },
    indent: { left: 720 },
  });
}

const doc = new Document({
  numbering: {
    config: [
      {
        reference: "bullets",
        levels: [{
          level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } }
        }]
      },
      {
        reference: "numbers",
        levels: [{
          level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } }
        }]
      },
    ]
  },
  styles: {
    default: { document: { run: { font: "Arial", size: 22 } } },
    paragraphStyles: [
      {
        id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 36, bold: true, font: "Arial", color: BLUE },
        paragraph: { spacing: { before: 400, after: 160 }, outlineLevel: 0 }
      },
      {
        id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 28, bold: true, font: "Arial", color: MEDIUM_BLUE },
        paragraph: { spacing: { before: 280, after: 140 }, outlineLevel: 1 }
      },
      {
        id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 24, bold: true, font: "Arial", color: "444444" },
        paragraph: { spacing: { before: 200, after: 120 }, outlineLevel: 2 }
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
            new TextRun({ text: "Rapport Technique — ", size: 18, font: "Arial", color: "666666" }),
            new TextRun({ text: "Système Multi-Agents Clean Code", size: 18, bold: true, font: "Arial", color: MEDIUM_BLUE }),
          ],
          border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: MEDIUM_BLUE, space: 1 } },
        })]
      })
    },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          children: [
            new TextRun({ text: "Projet n8n + Ollama + RAG (Qdrant)  |  ", size: 18, font: "Arial", color: "888888" }),
            new TextRun({ text: "Page ", size: 18, font: "Arial", color: "888888" }),
            new TextRun({ children: [PageNumber.CURRENT], size: 18, font: "Arial", color: "888888" }),
          ],
          alignment: AlignmentType.CENTER,
        })]
      })
    },
    children: [

      // ===== PAGE DE TITRE =====
      new Paragraph({ spacing: { after: 400 }, children: [] }),
      new Paragraph({
        children: [new TextRun({ text: "RAPPORT TECHNIQUE", size: 52, bold: true, font: "Arial", color: BLUE })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
      }),
      new Paragraph({
        children: [new TextRun({ text: "Système Multi-Agents pour l’Enseignement du Clean Code Java", size: 30, bold: true, font: "Arial", color: MEDIUM_BLUE })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 160 },
      }),
      new Paragraph({
        children: [new TextRun({ text: "Projet n8n + Ollama + RAG (Qdrant)", size: 24, italics: true, font: "Arial", color: "555555" })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 600 },
      }),
      separator(),
      new Paragraph({ spacing: { after: 200 }, children: [] }),

      // ===== 1. INTRODUCTION =====
      h(1, "1. Introduction"),
      h(2, "1.1 Contexte et Objectif"),
      p("L’enseignement de la qualité logicielle représente l’un des défis les plus persistants en formation informatique. Les étudiants produisent régulièrement du code fonctionnel mais techniquement déficient : nommages obscurs, fonctions surchargées, absence de commentaires pertinents, couplage excessif. La correction manuelle de ces défauts par les enseignants est chronophage et peu scalable."),
      new Paragraph({
        children: [
          new TextRun({ text: "Ce projet propose une réponse innovante : un ", size: 22, font: "Arial" }),
          new TextRun({ text: "système de mentorat pédagogique automatisé", size: 22, bold: true, font: "Arial" }),
          new TextRun({ text: ", fondé sur une architecture multi-agents IA, capable d’analyser du code Java soumis par un étudiant et de lui fournir :", size: 22, font: "Arial" }),
        ],
        spacing: { after: 120 },
      }),
      ...bullet([
        "Des corrections techniques précises fondées sur les principes du Clean Code,",
        "Un feedback socratique favorisant la réflexion critique plutôt que la simple correction.",
      ]),
      p("L’objectif est de simuler l’interaction avec un mentor expérimenté, disponible 24h/24, ancré dans les meilleures pratiques industrielles."),
      separator(),

      // ===== 2. ARCHITECTURE =====
      h(1, "2. Architecture du Système"),
      h(2, "2.1 Vue d’ensemble"),
      p("Le système repose sur trois piliers technologiques :"),

      new Table({
        width: { size: 9026, type: WidthType.DXA },
        columnWidths: [2500, 6526],
        rows: [
          new TableRow({
            children: [
              new TableCell({
                borders, width: { size: 2500, type: WidthType.DXA },
                shading: { fill: LIGHT_BLUE, type: ShadingType.CLEAR },
                margins: { top: 100, bottom: 100, left: 150, right: 150 },
                children: [new Paragraph({ children: [new TextRun({ text: "Composant", bold: true, size: 22, font: "Arial", color: BLUE })] })]
              }),
              new TableCell({
                borders, width: { size: 6526, type: WidthType.DXA },
                shading: { fill: LIGHT_BLUE, type: ShadingType.CLEAR },
                margins: { top: 100, bottom: 100, left: 150, right: 150 },
                children: [new Paragraph({ children: [new TextRun({ text: "Rôle", bold: true, size: 22, font: "Arial", color: BLUE })] })]
              }),
            ]
          }),
          ...([
            ["n8n", "Orchestrateur de flux (workflow automation)"],
            ["Ollama", "Moteur LLM local (inférence offline)"],
            ["Qdrant", "Base de données vectorielle (RAG)"],
          ].map(([comp, role], i) => new TableRow({
            children: [
              new TableCell({
                borders, width: { size: 2500, type: WidthType.DXA },
                shading: { fill: i % 2 === 0 ? "FFFFFF" : GRAY_BG, type: ShadingType.CLEAR },
                margins: { top: 80, bottom: 80, left: 150, right: 150 },
                children: [new Paragraph({ children: [new TextRun({ text: comp, bold: true, size: 22, font: "Arial" })] })]
              }),
              new TableCell({
                borders, width: { size: 6526, type: WidthType.DXA },
                shading: { fill: i % 2 === 0 ? "FFFFFF" : GRAY_BG, type: ShadingType.CLEAR },
                margins: { top: 80, bottom: 80, left: 150, right: 150 },
                children: [new Paragraph({ children: [new TextRun({ text: role, size: 22, font: "Arial" })] })]
              }),
            ]
          }))),
        ]
      }),
      new Paragraph({ spacing: { after: 200 }, children: [] }),
      p("L’architecture se décompose en deux flux principaux, indépendants mais complémentaires."),

      h(2, "2.2 Flux 1 — Pipeline d’Indexation RAG"),
      p("Ce flux est exécuté en amont, lors de l’alimentation de la base de connaissances."),
      new Paragraph({ children: [new TextRun({ text: "Étapes :", bold: true, size: 22, font: "Arial" })], spacing: { after: 80 } }),
      ...numbered([
        [new TextRun({ text: "Chargement du PDF (livre ", size: 22, font: "Arial" }), new TextRun({ text: "Clean Code", italics: true, size: 22, font: "Arial" }), new TextRun({ text: " de Robert C. Martin)", size: 22, font: "Arial" })],
        "Découpage en chunks sémantiques (chunking)",
        [new TextRun({ text: "Génération des embeddings via ", size: 22, font: "Arial" }), new TextRun({ text: "Embeddings Ollama", bold: true, size: 22, font: "Arial" }), new TextRun({ text: " (modèle nomic-embed-text)", size: 22, font: "Arial" })],
        [new TextRun({ text: "Insertion des vecteurs dans ", size: 22, font: "Arial" }), new TextRun({ text: "Qdrant Vector Store", bold: true, size: 22, font: "Arial" })],
      ]),
      new Paragraph({ children: [new TextRun({ text: "Ce pipeline transforme le livre en une mémoire vectorielle interrogeable, permettant aux agents de citer des passages pertinents lors de leurs analyses.", italics: true, size: 22, font: "Arial", color: "555555" })], spacing: { after: 160 } }),

      h(2, "2.3 Flux 2 — Pipeline d’Agents (Traitement des Requêtes)"),
      p("Ce flux est déclenché en temps réel par la soumission d’un code Java étudiant."),
      new Paragraph({ children: [new TextRun({ text: "Étapes :", bold: true, size: 22, font: "Arial" })], spacing: { after: 80 } }),
      ...numbered([
        [new TextRun({ text: "Webhook (POST)", bold: true, size: 22, font: "Arial" }), new TextRun({ text: " — Réception du code Java via requête HTTP", size: 22, font: "Arial" })],
        [new TextRun({ text: "AI Agent (Clean Coder)", bold: true, size: 22, font: "Arial" }), new TextRun({ text: " — Analyse technique du code", size: 22, font: "Arial" })],
        [new TextRun({ text: "AI Agent1 / AI Agent2", bold: true, size: 22, font: "Arial" }), new TextRun({ text: " — Chaîne de traitement et spécialisation", size: 22, font: "Arial" })],
        [new TextRun({ text: "Answer questions with a vector store", bold: true, size: 22, font: "Arial" }), new TextRun({ text: " — Interrogation de Qdrant (références livre)", size: 22, font: "Arial" })],
        [new TextRun({ text: "Respond to Webhook", bold: true, size: 22, font: "Arial" }), new TextRun({ text: " — Retour de la réponse structurée", size: 22, font: "Arial" })],
      ]),
      separator(),

      // ===== 3. METHODOLOGIE =====
      h(1, "3. Méthodologie — Séparation des Rôles Agents"),
      h(2, "3.1 Agent « Clean Coder » — Correction Technique"),
      new Paragraph({
        children: [new TextRun({ text: "Rôle : ", bold: true, size: 22, font: "Arial" }), new TextRun({ text: "Analyste de code, correcteur technique.", size: 22, font: "Arial" })],
        spacing: { after: 120 },
      }),
      new Paragraph({ children: [new TextRun({ text: "Comportement :", bold: true, size: 22, font: "Arial" })], spacing: { after: 80 } }),
      ...bullet([
        "Identifie les violations des principes SOLID, DRY, KISS",
        "Analyse les nommages (variables, méthodes, classes)",
        "Détecte les fonctions trop longues ou à responsabilités multiples",
        "Propose des refactorisations concrètes avec exemples de code corrigé",
        [new TextRun({ text: "Contrainte stricte : ", bold: true, size: 22, font: "Arial" }), new TextRun({ text: "Ne fournit PAS d’explications pédagogiques — uniquement des corrections factuelles", size: 22, font: "Arial" })],
      ]),
      new Paragraph({ spacing: { after: 120 }, children: [] }),
      new Paragraph({
        children: [new TextRun({ text: "Prompt système (extrait) :", bold: true, size: 22, font: "Arial" })],
        spacing: { after: 80 },
      }),
      new Paragraph({
        children: [new TextRun({ text: "« Tu es un expert en Clean Code Java. Analyse le code fourni et liste uniquement les violations des bonnes pratiques avec des corrections concrètes. Ne génère pas d’explication pédagogique. »", italics: true, size: 22, font: "Arial", color: "444444" })],
        indent: { left: 720 },
        border: { left: { style: BorderStyle.SINGLE, size: 6, color: MEDIUM_BLUE, space: 6 } },
        spacing: { after: 240 },
      }),

      h(2, "3.2 Agent « Mentor » — Feedback Socratique"),
      new Paragraph({
        children: [new TextRun({ text: "Rôle : ", bold: true, size: 22, font: "Arial" }), new TextRun({ text: "Pédagogue, guide par le questionnement.", size: 22, font: "Arial" })],
        spacing: { after: 120 },
      }),
      new Paragraph({ children: [new TextRun({ text: "Comportement :", bold: true, size: 22, font: "Arial" })], spacing: { after: 80 } }),
      ...bullet([
        "Prend en entrée l’analyse du Clean Coder",
        "Reformule les corrections sous forme de questions ouvertes",
        "Encourage l’étudiant à raisonner sur ses propres choix",
        "S’appuie sur les extraits RAG pour citer des principes du livre",
        [new TextRun({ text: "Contrainte stricte : ", bold: true, size: 22, font: "Arial" }), new TextRun({ text: "Ne produit pas de code corrigé — uniquement des questions et orientations", size: 22, font: "Arial" })],
      ]),
      new Paragraph({ spacing: { after: 120 }, children: [] }),
      new Paragraph({
        children: [new TextRun({ text: "Prompt système (extrait) :", bold: true, size: 22, font: "Arial" })],
        spacing: { after: 80 },
      }),
      new Paragraph({
        children: [new TextRun({ text: "« Tu es un mentor pédagogique. À partir de l’analyse fournie, pose des questions socratiques à l’étudiant pour l’amener à découvrir lui-même les corrections. Cite des principes du Clean Code si pertinent. »", italics: true, size: 22, font: "Arial", color: "444444" })],
        indent: { left: 720 },
        border: { left: { style: BorderStyle.SINGLE, size: 6, color: MEDIUM_BLUE, space: 6 } },
        spacing: { after: 240 },
      }),
      separator(),

      // ===== 4. BASE DE CONNAISSANCES =====
      h(1, "4. Base de Connaissances — Intégration du Livre « Clean Code »"),
      h(2, "4.1 Choix du corpus"),
      new Paragraph({
        children: [
          new TextRun({ text: "L’ouvrage ", size: 22, font: "Arial" }),
          new TextRun({ text: "Clean Code: A Handbook of Agile Software Craftsmanship", italics: true, size: 22, font: "Arial" }),
          new TextRun({ text: " de Robert C. Martin (2008) constitue la référence industrielle incontournable en matière de qualité de code. Son intégration via RAG permet aux agents de :", size: 22, font: "Arial" }),
        ],
        spacing: { after: 120 },
      }),
      ...bullet([
        "Citer des règles précises (ex. : « Règle du Boy Scout », « Single Responsibility Principle »)",
        "Ancrer les recommandations dans une autorité reconnue",
        "Adapter les conseils au contexte spécifique du code soumis",
      ]),

      h(2, "4.2 Pipeline d’Indexation"),
      new Paragraph({
        children: [
          new TextRun({ text: "Le PDF est traité par le nœud ", size: 22, font: "Arial" }),
          new TextRun({ text: "Qdrant Vector Store", bold: true, size: 22, font: "Arial" }),
          new TextRun({ text: " (avec embeddings Ollama), qui :", size: 22, font: "Arial" }),
        ],
        spacing: { after: 120 },
      }),
      ...bullet([
        "Découpe le texte en passages de ~500 tokens avec overlap",
        "Génère un vecteur sémantique par passage",
        "Stocke les paires (vecteur, texte) dans Qdrant",
      ]),
      new Paragraph({
        children: [
          new TextRun({ text: "Lors d’une requête, le nœud ", size: 22, font: "Arial" }),
          new TextRun({ text: "« Answer questions with a vector store »", bold: true, size: 22, font: "Arial" }),
          new TextRun({ text: " effectue une recherche par similarité cosinus pour retrouver les 3–5 passages les plus pertinents au code analysé.", size: 22, font: "Arial" }),
        ],
        spacing: { after: 160 },
      }),
      separator(),

      // ===== 5. DEFIS TECHNIQUES =====
      h(1, "5. Défis Techniques et Solutions"),

      h(2, "5.1 Gestion des flux de données via Webhooks"),
      new Paragraph({
        children: [new TextRun({ text: "Défi : ", bold: true, size: 22, font: "Arial", color: "C00000" }), new TextRun({ text: "Le code Java soumis doit transiter correctement entre Webhook d’entrée, agents, et Webhook de sortie, sans perte ni corruption.", size: 22, font: "Arial" })],
        spacing: { after: 120 },
      }),
      new Paragraph({ children: [new TextRun({ text: "Solution :", bold: true, size: 22, font: "Arial", color: "1F7820" })], spacing: { after: 80 } }),
      ...bullet([
        [new TextRun({ text: "Webhook POST avec body JSON structuré : ", size: 22, font: "Arial" }), new TextRun({ text: '{ "code": "...", "student_id": "..." }', size: 20, font: "Courier New", color: "555555" })],
        [new TextRun({ text: "Passage explicite des données via expressions n8n : ", size: 22, font: "Arial" }), new TextRun({ text: "{{ $json.body.code }}", size: 20, font: "Courier New", color: "555555" })],
        [new TextRun({ text: "Réponse normalisée avec les champs ", size: 22, font: "Arial" }), new TextRun({ text: "corrections", size: 20, font: "Courier New", color: "555555" }), new TextRun({ text: ", ", size: 22, font: "Arial" }), new TextRun({ text: "feedback_mentor", size: 20, font: "Courier New", color: "555555" }), new TextRun({ text: ", ", size: 22, font: "Arial" }), new TextRun({ text: "references_clean_code", size: 20, font: "Courier New", color: "555555" })],
      ]),

      h(2, "5.2 Fuites de rôle entre agents"),
      new Paragraph({
        children: [new TextRun({ text: "Défi : ", bold: true, size: 22, font: "Arial", color: "C00000" }), new TextRun({ text: "Sans contrainte explicite, l’Agent Clean Coder produisait des explications pédagogiques, créant redondance et confusion.", size: 22, font: "Arial" })],
        spacing: { after: 120 },
      }),
      new Paragraph({ children: [new TextRun({ text: "Solution :", bold: true, size: 22, font: "Arial", color: "1F7820" })], spacing: { after: 80 } }),
      ...bullet([
        "Prompts systèmes stricts avec interdictions explicites pour chaque agent",
        "Format de sortie JSON structuré pour forcer la séparation des responsabilités",
        "Chaînage séquentiel : le Mentor reçoit uniquement l’output du Clean Coder, jamais le code brut",
      ]),

      h(2, "5.3 Qualité des embeddings locaux"),
      new Paragraph({
        children: [new TextRun({ text: "Défi : ", bold: true, size: 22, font: "Arial", color: "C00000" }), new TextRun({ text: "Les modèles d’embeddings locaux (Ollama) peuvent affecter la pertinence des résultats RAG.", size: 22, font: "Arial" })],
        spacing: { after: 120 },
      }),
      new Paragraph({ children: [new TextRun({ text: "Solution :", bold: true, size: 22, font: "Arial", color: "1F7820" })], spacing: { after: 80 } }),
      ...bullet([
        [new TextRun({ text: "Sélection du modèle ", size: 22, font: "Arial" }), new TextRun({ text: "nomic-embed-text", size: 20, font: "Courier New" }), new TextRun({ text: " (performant pour le code et le texte technique)", size: 22, font: "Arial" })],
        "Optimisation du chunking (taille et overlap des passages)",
        "Tests de pertinence sur un échantillon de requêtes types avant déploiement",
      ]),
      separator(),

      // ===== 6. CONCLUSION =====
      h(1, "6. Conclusion"),
      new Paragraph({
        children: [
          new TextRun({ text: "Ce système démontre la faisabilité d’un mentor pédagogique IA entièrement ", size: 22, font: "Arial" }),
          new TextRun({ text: "local et souverain", bold: true, size: 22, font: "Arial" }),
          new TextRun({ text: ", respectueux de la confidentialité des données étudiantes, et ancré dans une base de connaissances de référence. La séparation claire entre correction technique et feedback socratique constitue l’", size: 22, font: "Arial" }),
          new TextRun({ text: "innovation pédagogique centrale", bold: true, size: 22, font: "Arial" }),
          new TextRun({ text: " du projet.", size: 22, font: "Arial" }),
        ],
        spacing: { after: 200 },
      }),
    ]
  }]
});

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync("C:/Users/douae/projet_SMA/documents/Rapport_Technique_SMA_CleanCode.docx", buf);
  console.log("Rapport_Technique_SMA_CleanCode.docx created");
});
