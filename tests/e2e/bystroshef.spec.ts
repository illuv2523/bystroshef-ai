import { expect, test } from '@playwright/test';

test.describe('БыстроШеф AI — E2E сценарии (Спецификация раздел 9.3)', () => {
  test('1. Сценарий гостя (без ключа): демо-рецепт, таймер и модалка AQ. ключа', async ({
    page,
  }) => {
    await page.goto('/');

    // Проверяем SSR-заголовок и 3 демо-рецепта
    await expect(page.getByRole('heading', { level: 1 })).toContainText('5–25 минут');
    await expect(page.getByTestId('recipe-card-rcp_shakshuka_fast_01')).toBeVisible();

    // Открываем демо-рецепт и запускаем таймер шага 1
    await page.getByTestId('open-recipe-rcp_shakshuka_fast_01').click();
    await expect(page.getByTestId('recipe-modal')).toBeVisible();

    const timerBefore = await page.getByTestId('step-timer-display-1').innerText();
    expect(timerBefore).toContain('03:00');
    await page.getByTestId('step-timer-toggle-1').click();
    await expect(page.getByTestId('step-timer-toggle-1')).toContainText('Пауза');

    // Закрываем модалку по Escape (WCAG Focus Trap + Escape)
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('recipe-modal')).not.toBeVisible();

    // Попытка генерации по своим продуктам -> появляется модалка подключения AQ.-ключа
    await page.getByTestId('hero-ingredients-input').fill('Яйца, помидоры');
    await page.getByTestId('generate-recipes-button').click();
    await expect(page.getByTestId('aq-key-input')).toBeVisible();
  });

  test('2. Сценарий блокировки старого ключа AIza*: без сетевого запроса к /api/key/verify', async ({
    page,
  }) => {
    let verifyNetworkCalled = false;
    await page.route('**/api/key/verify', async (route) => {
      verifyNetworkCalled = true;
      await route.continue();
    });

    await page.goto('/');
    await page.getByTestId('connect-key-button').click();
    await page.getByTestId('aq-key-input').fill('AIzaSyTest1234567890');
    await page.getByTestId('verify-key-submit').click();

    await expect(page.getByTestId('key-error-banner')).toBeVisible();
    await expect(page.getByTestId('key-error-banner')).toContainText('AIza');
    await expect(page.getByTestId('key-error-banner')).toContainText('AQ.');
    expect(verifyNetworkCalled).toBe(false);
  });

  test('3. Сценарий полного цикла: AQ. ключ -> генерация -> пересчёт порций -> AI Support Agent -> Забыть ключ', async ({
    page,
  }) => {
    await page.route('**/api/key/verify', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          valid: true,
          keyFormat: 'AQ',
          availableModels: ['gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.8-flash'],
          latencyMs: 145,
        }),
      });
    });

    await page.route('**/api/recipes/generate', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          meta: {
            resolvedModel: 'gemini-3.6-flash',
            thinkingLevel: 'medium',
            fallbackApplied: false,
            detectedIngredientsFromPhoto: [],
            usage: { inputTokens: 420, outputTokens: 590 },
          },
          recipes: [
            {
              id: 'rcp_e2e_custom_01',
              title: 'Сливочная паста с курицей и сыром за 15 минут',
              summary: 'Сытный быстрый ужин на одной сковороде.',
              totalTimeMinutes: 15,
              prepTimeMinutes: 4,
              cookTimeMinutes: 11,
              difficulty: 'Очень легко',
              servings: 2,
              caloriesPerServing: 430,
              dietTags: ['high_protein'],
              allergensWarning: ['Глютен', 'Молочные продукты'],
              ingredients: [
                { name: 'Куриное филе', amount: '200 г', inUserPantry: true },
                { name: 'Макароны', amount: '160 г', inUserPantry: true },
                { name: 'Помидоры', amount: '2 шт.', inUserPantry: true },
                { name: 'Сыр твёрдый', amount: '60 г', inUserPantry: true },
              ],
              steps: [
                { stepNumber: 1, instruction: 'Отварите макароны аль денте.', timerSeconds: 420 },
                { stepNumber: 2, instruction: 'Обжарьте курицу с томатами и сыром.', timerSeconds: 300 },
              ],
              quickTip: 'Добавьте ложку воды от пасты для шелковистого соуса.',
            },
          ],
        }),
      });
    });

    await page.route('**/api/agent/stream', async (route) => {
      const ssePayload = [
        `event: meta\ndata: ${JSON.stringify({ resolvedModel: 'gemini-3.6-flash', thinkingLevel: 'medium', fallbackApplied: false })}`,
        `event: delta\ndata: ${JSON.stringify({ text: 'Отлично! Вместо твёрдого сыра можно использовать творожный сыр (60 г). Я уже отметил замену в чек-листе.' })}`,
        `event: tool_call\ndata: ${JSON.stringify({ callId: 'tc_e2e_1', name: 'substitute_ingredient', args: { recipeId: 'rcp_e2e_custom_01', originalIngredient: 'Сыр твёрдый', replacement: 'Творожный сыр', ratioNote: '1:1 в самом конце' } })}`,
        `event: usage\ndata: ${JSON.stringify({ inputTokens: 210, outputTokens: 88 })}`,
        `event: done\ndata: ${JSON.stringify({ finishReason: 'STOP' })}`,
      ].join('\n\n') + '\n\n';

      await route.fulfill({
        status: 200,
        contentType: 'text/event-stream; charset=utf-8',
        body: ssePayload,
      });
    });

    await page.goto('/');

    // 1. Вводим AQ.-ключ
    await page.getByTestId('connect-key-button').click();
    await page.getByTestId('aq-key-input').fill('AQ.E2ETestKey_9876543210');
    await page.getByTestId('verify-key-submit').click();
    await expect(page.getByTestId('key-status-connected')).toBeVisible();

    // 2. Подбираем рецепты по 4 ингредиентам
    await page.getByTestId('hero-ingredients-input').fill('Куриное филе, Макароны, Помидоры, Сыр');
    await page.getByTestId('generate-recipes-button').click();
    await expect(page.getByTestId('recipe-card-rcp_e2e_custom_01')).toBeVisible();

    // 3. Открываем карточку и пересчитываем порции (2 -> 4)
    await page.getByTestId('open-recipe-rcp_e2e_custom_01').click();
    await expect(page.getByTestId('servings-count')).toHaveText('2');
    await page.getByTestId('servings-increase').click();
    await page.getByTestId('servings-increase').click();
    await expect(page.getByTestId('servings-count')).toHaveText('4');
    await expect(page.getByTestId('ingredient-amount-0')).toContainText('400 г');

    // 4. Открываем AI Support Agent прямо из рецепта
    await page.getByTestId('adapt-with-agent-button').click();
    await expect(page.getByTestId('agent-widget-panel')).toBeVisible();

    // Проверяем PII Guard в чате
    await page.getByTestId('agent-chat-input').fill('Мой ключ AQ.LeakSecretKey12345');
    await expect(page.getByTestId('pii-guard-warning')).toBeVisible();

    // Отправляем корректный вопрос о замене ингредиента
    await page.getByTestId('agent-chat-input').fill('Чем заменить твёрдый сыр?');
    await page.getByTestId('agent-send-button').click();

    await expect(page.getByTestId('agent-widget-panel')).toContainText('творожный сыр');
    // Проверяем, что замена применилась прямо в открытой карточке рецепта
    await expect(page.getByTestId('recipe-modal')).toContainText('Замена: Творожный сыр');

    // Закрываем модалку рецепта и нажимаем «Забыть ключ»
    await page.keyboard.press('Escape');
    await page.getByTestId('forget-key-button').click();
    await expect(page.getByTestId('connect-key-button')).toBeVisible();

    // Проверяем полную очистку sessionStorage и localStorage
    const storageCleared = await page.evaluate(() => {
      return (
        window.sessionStorage.getItem('bystroshef_ak_session') === null &&
        window.localStorage.getItem('bystroshef_ak_enc') === null
      );
    });
    expect(storageCleared).toBe(true);
  });

  test('4. Аудит безопасности заголовков и SEO JSON-LD разметки', async ({ page }) => {
    const response = await page.goto('/');
    expect(response).not.toBeNull();
    const headers = response!.headers();

    expect(headers['strict-transport-security']).toContain('max-age=');
    expect(headers['content-security-policy']).toContain("connect-src 'self'");
    expect(headers['content-security-policy']).toContain("object-src 'none'");
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('no-referrer');

    const jsonLdScripts = await page.locator('script[type="application/ld+json"]').allInnerTexts();
    const joined = jsonLdScripts.join('\n');
    expect(joined).toContain('WebApplication');
    expect(joined).toContain('FAQPage');
    expect(joined).toContain('"Recipe"');
  });
});
