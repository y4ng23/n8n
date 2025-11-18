import { useRoute } from 'vue-router';
import { createTestingPinia } from '@pinia/testing';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick } from 'vue';
import type { MockedStore } from '@/__tests__/utils';
import { mockedStore } from '@/__tests__/utils';
import { useTelemetryInitializer } from './useTelemetryInitializer';
import { useRootStore } from '@n8n/stores/useRootStore';
import { useSettingsStore } from '@/app/stores/settings.store';
import { useUsersStore } from '@/features/settings/users/users.store';
import { useTelemetry } from '@/app/composables/useTelemetry';
import { useProjectsStore } from '@/features/collaboration/projects/projects.store';

vi.mock('vue-router', () => {
	const meta = {};
	return {
		useRouter: vi.fn(),
		useRoute: () => ({
			meta,
		}),
		RouterLink: {
			template: '<a><slot /></a>',
		},
	};
});

vi.mock('@/app/composables/useTelemetry', () => {
	const init = vi.fn();
	return {
		useTelemetry: () => ({
			init,
		}),
	};
});

const TestComponent = defineComponent({
	setup() {
		useTelemetryInitializer();
		return () => h('div');
	},
});

let route: ReturnType<typeof useRoute>;
let rootStore: MockedStore<typeof useRootStore>;
let settingsStore: MockedStore<typeof useSettingsStore>;
let usersStore: MockedStore<typeof useUsersStore>;
let projectsStore: MockedStore<typeof useProjectsStore>;
let telemetryPlugin: ReturnType<typeof useTelemetry>;

describe('useTelemetryInitializer', () => {
	beforeEach(() => {
		vi.clearAllMocks();

		route = useRoute();
		rootStore = mockedStore(useRootStore);
		settingsStore = mockedStore(useSettingsStore);
		usersStore = mockedStore(useUsersStore);
		projectsStore = mockedStore(useProjectsStore);
		telemetryPlugin = useTelemetry();
	});

	it('should not throw error when called', async () => {
		expect(() =>
			mount(TestComponent, { global: { plugins: [createTestingPinia()] } }),
		).not.toThrow();
	});

	it('should initialize if telemetry is enabled in settings and not disabled on the route', async () => {
		settingsStore.telemetry = {
			enabled: true,
		};
		usersStore.currentUserId = '123';
		rootStore.instanceId = '456';
		rootStore.versionCli = '1.0.0';
		projectsStore.personalProject = { id: '789' } as any;

		mount(TestComponent, { global: { plugins: [createTestingPinia()] } });

		await nextTick();

		expect(telemetryPlugin.init).toHaveBeenCalledWith(
			{
				enabled: true,
			},
			expect.objectContaining({
				userId: '123',
				instanceId: '456',
				projectId: '789',
				versionCli: '1.0.0',
			}),
		);
	});

	it('should not initialize if telemetry is disabled in settings', async () => {
		settingsStore.telemetry = {
			enabled: false,
		};
		mount(TestComponent, { global: { plugins: [createTestingPinia()] } });

		await nextTick();

		expect(telemetryPlugin.init).not.toHaveBeenCalled();
	});

	it('should not initialize if telemetry is disabled on the route', async () => {
		settingsStore.telemetry = {
			enabled: true,
		};
		route.meta.telemetry = {
			disabled: true,
		};
		mount(TestComponent, { global: { plugins: [createTestingPinia()] } });

		await nextTick();

		expect(telemetryPlugin.init).not.toHaveBeenCalled();
	});
});
