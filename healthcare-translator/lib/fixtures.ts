import type { DemoLanguage } from "./demo-text"

// Authored fixed examples, not AI output, not validated medical translations.
// No network request is needed for any of these.
export const EXAMPLES = [
  {
    id: "hello",
    label: "Introduce the fictional demonstration",
    text: {
      "en-US": "Hello. This is a fictional demonstration.",
      "es-ES": "Hola. Esta es una demostración ficticia.",
      "fr-FR": "Bonjour. Ceci est une démonstration fictive.",
      "de-DE": "Hallo. Dies ist eine fiktive Demonstration.",
      "zh-CN": "你好。这是一个虚构的演示。",
      "ar-SA": "مرحبًا. هذا عرض توضيحي خيالي.",
      "ru-RU": "Здравствуйте. Это вымышленная демонстрация.",
      "pt-BR": "Olá. Esta é uma demonstração fictícia.",
      "ja-JP": "こんにちは。これは架空のデモです。",
      "hi-IN": "नमस्ते। यह एक काल्पनिक प्रदर्शन है।",
    },
  },
  {
    id: "repeat",
    label: "Ask someone to repeat",
    text: {
      "en-US": "Could you repeat that, please?",
      "es-ES": "¿Podría repetir eso, por favor?",
      "fr-FR": "Pourriez-vous répéter, s’il vous plaît ?",
      "de-DE": "Könnten Sie das bitte wiederholen?",
      "zh-CN": "请您再说一遍，好吗？",
      "ar-SA": "هل يمكنك تكرار ذلك، من فضلك؟",
      "ru-RU": "Не могли бы вы повторить это, пожалуйста?",
      "pt-BR": "Você poderia repetir isso, por favor?",
      "ja-JP": "もう一度言っていただけますか？",
      "hi-IN": "क्या आप कृपया इसे दोहरा सकते हैं?",
    },
  },
  {
    id: "interpreter",
    label: "Request a qualified interpreter",
    text: {
      "en-US": "I would like a qualified interpreter, please.",
      "es-ES": "Quisiera un intérprete cualificado, por favor.",
      "fr-FR": "Je souhaiterais un interprète qualifié, s’il vous plaît.",
      "de-DE": "Ich hätte bitte gern einen qualifizierten Dolmetscher.",
      "zh-CN": "我想请一位合格的口译员。",
      "ar-SA": "أود الاستعانة بمترجم شفهي مؤهل، من فضلك.",
      "ru-RU": "Мне нужен квалифицированный устный переводчик, пожалуйста.",
      "pt-BR": "Gostaria de um intérprete qualificado, por favor.",
      "ja-JP": "資格のある通訳者をお願いします。",
      "hi-IN": "कृपया मुझे एक योग्य दुभाषिए की आवश्यकता है।",
    },
  },
] satisfies { id: string; label: string; text: Record<DemoLanguage, string> }[]
