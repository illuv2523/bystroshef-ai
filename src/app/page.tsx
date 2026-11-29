import { headers } from 'next/headers';
import { Header } from '@/components/landing/Header';
import { HeroGenerator } from '@/components/landing/HeroGenerator';
import { RecipeGrid } from '@/components/landing/RecipeGrid';
import { Categories } from '@/components/landing/Categories';
import { ModelCompare } from '@/components/landing/ModelCompare';
import { KeyGuide } from '@/components/landing/KeyGuide';
import { Benefits } from '@/components/landing/Benefits';
import { FAQ } from '@/components/landing/FAQ';
import { Footer } from '@/components/landing/Footer';
import { ClientOverlays } from '@/components/ClientOverlays';
import { DEMO_RECIPES, FAQ_ITEMS } from '@/lib/data/demoRecipes';

export default async function HomePage() {
  const hdrs = await headers();
  const nonce = hdrs.get('x-nonce') || undefined;

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  const demoRecipesJsonLd = DEMO_RECIPES.map((recipe) => ({
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: recipe.title,
    description: recipe.summary,
    prepTime: `PT${recipe.prepTimeMinutes}M`,
    cookTime: `PT${recipe.cookTimeMinutes}M`,
    totalTime: `PT${recipe.totalTimeMinutes}M`,
    recipeYield: `${recipe.servings} порц.`,
    nutrition: {
      '@type': 'NutritionInformation',
      calories: `${recipe.caloriesPerServing} kcal`,
    },
    recipeIngredient: recipe.ingredients.map((i) => `${i.name} — ${i.amount}`),
    recipeInstructions: recipe.steps.map((s) => ({
      '@type': 'HowToStep',
      position: s.stepNumber,
      text: s.instruction,
    })),
  }));

  return (
    <div className="flex min-h-screen flex-col">
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: JSON.stringify(demoRecipesJsonLd) }}
      />

      {/* Секция 1: Header */}
      <Header />

      <main className="flex-1">
        {/* Секция 2: Hero-блок генератора */}
        <HeroGenerator />

        {/* Секция 3: Зона выдачи рецептов (демо-рецепты и ИИ-результаты) */}
        <RecipeGrid />

        {/* Секция 5: Быстрые категории (6 пресетов) */}
        <Categories />

        {/* Секция 6: Сравнение Gemini 3.5 / 3.6 / 3.8 */}
        <ModelCompare />

        {/* Секция 7: Гайд «Ключ за 60 секунд» (AIza vs AQ.) */}
        <KeyGuide />

        {/* Секция 8: Преимущества и кейсы AI Support Agent */}
        <Benefits />

        {/* Секция 9: FAQ */}
        <FAQ />
      </main>

      {/* Секция 9: Footer */}
      <Footer />

      {/* Секция 4 (RecipeModal), KeyConnectModal и Секция 9 (AgentWidget) — ленивая подгрузка */}
      <ClientOverlays />
    </div>
  );
}
