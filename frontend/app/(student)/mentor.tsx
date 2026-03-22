import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { aapi, usePageFetch, useApiCall, PageURI, Action } from '../../utils/AAPI';
import ProgressBar from '../../components/ProgressBar';
import {
  MessageCircle, Send, Plus, ArrowLeft, Brain, TrendingUp, Target,
  AlertTriangle, ChevronRight, Sparkles, BarChart3, Award,
} from 'lucide-react-native';

type ViewMode = 'dashboard' | 'chat_list' | 'chat';

export default function MentorScreen() {
  const { colors, spacing, radius } = useTheme();
  const { user } = useAuth();
  const [view, setView] = useState<ViewMode>('dashboard');
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const s = makeStyles(colors, spacing, radius);

  return (
    <SafeAreaView style={s.safe}>
      {view === 'dashboard' && (
        <DashboardView
          colors={colors} spacing={spacing} radius={radius} s={s}
          onOpenChat={() => setView('chat_list')}
        />
      )}
      {view === 'chat_list' && (
        <ChatListView
          colors={colors} spacing={spacing} radius={radius} s={s}
          onBack={() => setView('dashboard')}
          onOpenSession={(id: string) => { setActiveSessionId(id); setView('chat'); }}
        />
      )}
      {view === 'chat' && activeSessionId && (
        <ChatView
          sessionId={activeSessionId}
          colors={colors} spacing={spacing} radius={radius} s={s}
          onBack={() => setView('chat_list')}
        />
      )}
    </SafeAreaView>
  );
}

function DashboardView({ colors, spacing, radius, s, onOpenChat }: any) {
  const { data, loading, refetch } = usePageFetch(PageURI.STUDENT_MENTOR_DASHBOARD);
  const { execute } = useApiCall();
  const [refreshing, setRefreshing] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);

  const onRefresh = async () => { setRefreshing(true); await refetch(); setRefreshing(false); };

  const generateReport = async () => {
    setGeneratingReport(true);
    try {
      await execute(Action.MENTOR_REPORT_GENERATE, {});
      await refetch();
      Alert.alert('Report Generated', 'Your latest academic report is ready!');
    } catch {
      Alert.alert('Error', 'Failed to generate report. Please try again.');
    }
    setGeneratingReport(false);
  };

  const dismissNudge = async (nudgeId: string) => {
    try {
      await execute(Action.MENTOR_NUDGE_READ, { nudge_id: nudgeId });
      refetch();
    } catch {}
  };

  if (loading) return <View style={s.center}><ActivityIndicator color={colors.brand_primary} size="large" /><Text style={[s.loadText, { color: colors.text_tertiary }]}>Loading mentor data...</Text></View>;

  const analytics = data?.analytics;
  const nudges = data?.nudges || [];
  const report = data?.latest_report;

  return (
    <ScrollView contentContainerStyle={s.scroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand_primary} />}>
      <View style={[s.hero, { backgroundColor: colors.brand_primary }]}>
        <View style={s.heroTop}>
          <View>
            <Text style={[s.heroGreeting, { color: colors.brand_contrast + 'CC' }]}>AI Mentor</Text>
            <Text style={[s.heroName, { color: colors.brand_contrast }]}>Your Academic Guide</Text>
          </View>
          <Brain size={32} color={colors.brand_contrast} />
        </View>
      </View>

      {/* Quick Chat Button */}
      <TouchableOpacity style={[s.chatButton, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={onOpenChat}>
        <View style={[s.chatIconBox, { backgroundColor: colors.brand_primary + '18' }]}>
          <MessageCircle size={20} color={colors.brand_primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.chatButtonTitle, { color: colors.text_primary }]}>Chat with Mentor</Text>
          <Text style={[s.chatButtonSub, { color: colors.text_tertiary }]}>Get help with tasks, study tips, and more</Text>
        </View>
        <ChevronRight size={18} color={colors.text_tertiary} />
      </TouchableOpacity>

      {/* Nudges */}
      {nudges.length > 0 && (
        <View style={{ marginBottom: spacing.lg }}>
          <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Notifications</Text>
          {nudges.map((n: any) => (
            <TouchableOpacity key={n.nudge_id} onPress={() => dismissNudge(n.nudge_id)}
              style={[s.nudgeCard, {
                backgroundColor: colors.surface, borderColor: colors.border,
                borderLeftColor: n.type === 'attendance_alert' ? colors.error : n.type === 'goal_reminder' ? colors.warning : n.type === 'encouragement' ? colors.success : colors.info,
                borderLeftWidth: 3,
              }]}>
              {n.type === 'encouragement' ? <Award size={18} color={colors.success} /> :
               n.type === 'attendance_alert' ? <AlertTriangle size={18} color={colors.error} /> :
               <Target size={18} color={colors.warning} />}
              <Text style={[s.nudgeText, { color: colors.text_primary }]} numberOfLines={3}>{n.content}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Analytics Overview */}
      {analytics && (
        <View style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={s.cardHeader}>
            <BarChart3 size={18} color={colors.brand_primary} />
            <Text style={[s.sectionTitle, { color: colors.text_primary, marginBottom: 0 }]}>Performance Overview</Text>
          </View>

          <View style={s.statRow}>
            <View style={s.statItem}>
              <Text style={[s.statValue, { color: colors.text_primary }]}>{analytics.overallAverage}%</Text>
              <Text style={[s.statLabel, { color: colors.text_tertiary }]}>Average</Text>
            </View>
            <View style={s.statItem}>
              <Text style={[s.statValue, { color: colors.text_primary }]}>{analytics.attendanceRate}%</Text>
              <Text style={[s.statLabel, { color: colors.text_tertiary }]}>Attendance</Text>
            </View>
            <View style={s.statItem}>
              <Text style={[s.statValue, { color: colors.text_primary }]}>{analytics.peerPercentile}th</Text>
              <Text style={[s.statLabel, { color: colors.text_tertiary }]}>Percentile</Text>
            </View>
          </View>

          {analytics.gradesTrend?.length > 0 && (
            <View style={{ marginTop: spacing.md }}>
              <Text style={[s.subTitle, { color: colors.text_secondary }]}>Subject Trends</Text>
              {analytics.gradesTrend.map((t: any) => (
                <View key={t.subject} style={s.trendRow}>
                  <Text style={[s.trendSubject, { color: colors.text_primary }]} numberOfLines={1}>{t.subject}</Text>
                  <View style={[s.trendBadge, { backgroundColor: t.trend === 'improving' ? colors.success + '20' : t.trend === 'declining' ? colors.error + '20' : colors.text_tertiary + '20' }]}>
                    <TrendingUp size={12} color={t.trend === 'improving' ? colors.success : t.trend === 'declining' ? colors.error : colors.text_tertiary} style={t.trend === 'declining' ? { transform: [{ rotate: '180deg' }] } : undefined} />
                    <Text style={{ fontSize: 11, fontWeight: '600', color: t.trend === 'improving' ? colors.success : t.trend === 'declining' ? colors.error : colors.text_tertiary, marginLeft: 4 }}>{t.trend}</Text>
                  </View>
                  <Text style={[s.trendScore, { color: colors.text_secondary }]}>{t.scores[t.scores.length - 1]}%</Text>
                </View>
              ))}
            </View>
          )}

          {/* Risk level */}
          {analytics.riskLevel !== 'low' && (
            <View style={[s.riskBanner, { backgroundColor: analytics.riskLevel === 'high' ? colors.error + '15' : colors.warning + '15' }]}>
              <AlertTriangle size={16} color={analytics.riskLevel === 'high' ? colors.error : colors.warning} />
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <Text style={[s.riskTitle, { color: analytics.riskLevel === 'high' ? colors.error : colors.warning }]}>
                  {analytics.riskLevel === 'high' ? 'Needs Attention' : 'Watch Out'}
                </Text>
                {analytics.riskFactors?.map((f: string, i: number) => (
                  <Text key={i} style={[s.riskFactor, { color: colors.text_secondary }]}>{f}</Text>
                ))}
              </View>
            </View>
          )}

          {/* Goals summary */}
          {analytics.goalStats && (
            <View style={{ marginTop: spacing.md }}>
              <Text style={[s.subTitle, { color: colors.text_secondary }]}>Goals</Text>
              <View style={s.statRow}>
                <View style={s.statItem}>
                  <Text style={[s.statValue, { color: colors.success }]}>{analytics.goalStats.completed}</Text>
                  <Text style={[s.statLabel, { color: colors.text_tertiary }]}>Done</Text>
                </View>
                <View style={s.statItem}>
                  <Text style={[s.statValue, { color: colors.info }]}>{analytics.goalStats.active}</Text>
                  <Text style={[s.statLabel, { color: colors.text_tertiary }]}>Active</Text>
                </View>
                <View style={s.statItem}>
                  <Text style={[s.statValue, { color: colors.error }]}>{analytics.goalStats.overdue}</Text>
                  <Text style={[s.statLabel, { color: colors.text_tertiary }]}>Overdue</Text>
                </View>
              </View>
            </View>
          )}
        </View>
      )}

      {/* Latest Report */}
      {report && (
        <View style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Latest Report</Text>
          <Text style={[s.reportDate, { color: colors.text_tertiary }]}>
            {new Date(report.generated_at).toLocaleDateString()} ({report.report_type})
          </Text>
          <Text style={[s.reportSummary, { color: colors.text_secondary }]} numberOfLines={8}>
            {report.summary}
          </Text>
        </View>
      )}

      {/* Generate Report */}
      <TouchableOpacity style={[s.genButton, { backgroundColor: colors.brand_primary }]} onPress={generateReport} disabled={generatingReport}>
        {generatingReport ? <ActivityIndicator color={colors.brand_contrast} size="small" /> : <Sparkles size={18} color={colors.brand_contrast} />}
        <Text style={[s.genButtonText, { color: colors.brand_contrast }]}>{generatingReport ? 'Generating...' : 'Generate Fresh Report'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function ChatListView({ colors, spacing, radius, s, onBack, onOpenSession }: any) {
  const { data, loading, refetch } = usePageFetch(PageURI.STUDENT_MENTOR_CHAT);
  const { execute } = useApiCall();

  const createNew = async () => {
    try {
      const session = await execute(Action.MENTOR_CHAT_NEW_SESSION, {});
      onOpenSession(session.session_id);
    } catch {
      Alert.alert('Error', 'Failed to create chat session');
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={[s.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={onBack}><ArrowLeft size={22} color={colors.text_primary} /></TouchableOpacity>
        <Text style={[s.headerTitle, { color: colors.text_primary }]}>Mentor Chats</Text>
        <TouchableOpacity onPress={createNew}><Plus size={22} color={colors.brand_primary} /></TouchableOpacity>
      </View>

      {loading ? (
        <View style={s.center}><ActivityIndicator color={colors.brand_primary} /></View>
      ) : (
        <ScrollView contentContainerStyle={s.scroll}>
          {(!data?.sessions || data.sessions.length === 0) ? (
            <View style={s.emptyState}>
              <MessageCircle size={48} color={colors.text_tertiary} />
              <Text style={[s.emptyTitle, { color: colors.text_primary }]}>No chats yet</Text>
              <Text style={[s.emptySub, { color: colors.text_tertiary }]}>Start a conversation with your AI mentor</Text>
              <TouchableOpacity style={[s.genButton, { backgroundColor: colors.brand_primary }]} onPress={createNew}>
                <Plus size={18} color={colors.brand_contrast} />
                <Text style={[s.genButtonText, { color: colors.brand_contrast }]}>New Chat</Text>
              </TouchableOpacity>
            </View>
          ) : (
            data.sessions.map((sess: any) => (
              <TouchableOpacity key={sess.session_id}
                style={[s.sessionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => onOpenSession(sess.session_id)}>
                <MessageCircle size={18} color={colors.brand_primary} />
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text style={[s.sessionTitle, { color: colors.text_primary }]} numberOfLines={1}>{sess.title}</Text>
                  <Text style={[s.sessionDate, { color: colors.text_tertiary }]}>
                    {new Date(sess.last_message_at).toLocaleDateString()}
                  </Text>
                </View>
                <ChevronRight size={16} color={colors.text_tertiary} />
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

function ChatView({ sessionId, colors, spacing, radius, s, onBack }: any) {
  const { data, loading } = usePageFetch(PageURI.STUDENT_MENTOR_CHAT_MESSAGES, { session_id: sessionId });
  const { execute, loading: sending } = useApiCall();
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (data?.messages) setMessages(data.messages);
  }, [data]);

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages]);

  const send = async () => {
    if (!input.trim() || sending) return;
    const text = input.trim();
    setInput('');

    const tempUserMsg = { message_id: `temp_${Date.now()}`, role: 'user', content: text, created_at: new Date().toISOString() };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const result = await execute(Action.MENTOR_CHAT_SEND, { session_id: sessionId, content: text });
      const assistantMsg = { message_id: `resp_${Date.now()}`, role: 'assistant', content: result.reply, created_at: new Date().toISOString() };
      setMessages(prev => [...prev, assistantMsg]);
    } catch {
      Alert.alert('Error', 'Failed to get response. Please try again.');
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={0}>
      <View style={[s.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={onBack}><ArrowLeft size={22} color={colors.text_primary} /></TouchableOpacity>
        <Text style={[s.headerTitle, { color: colors.text_primary }]} numberOfLines={1}>Mentor Chat</Text>
        <Brain size={22} color={colors.brand_primary} />
      </View>

      <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xl }}>
        {loading ? (
          <View style={s.center}><ActivityIndicator color={colors.brand_primary} /></View>
        ) : messages.length === 0 ? (
          <View style={s.emptyState}>
            <Brain size={48} color={colors.text_tertiary} />
            <Text style={[s.emptyTitle, { color: colors.text_primary }]}>Hi there!</Text>
            <Text style={[s.emptySub, { color: colors.text_tertiary }]}>I'm your AI mentor. Ask me about your studies, goals, or anything academic!</Text>
          </View>
        ) : (
          messages.map((msg: any) => (
            <View key={msg.message_id} style={[
              s.messageBubble,
              msg.role === 'user'
                ? { alignSelf: 'flex-end', backgroundColor: colors.brand_primary }
                : { alignSelf: 'flex-start', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
            ]}>
              <Text style={[s.messageText, { color: msg.role === 'user' ? colors.brand_contrast : colors.text_primary }]}>
                {msg.content}
              </Text>
            </View>
          ))
        )}
        {sending && (
          <View style={[s.messageBubble, { alignSelf: 'flex-start', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]}>
            <ActivityIndicator size="small" color={colors.brand_primary} />
            <Text style={[s.messageText, { color: colors.text_tertiary, marginLeft: 8 }]}>Thinking...</Text>
          </View>
        )}
      </ScrollView>

      <View style={[s.inputBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <TextInput
          style={[s.textInput, { backgroundColor: colors.background, color: colors.text_primary, borderColor: colors.border }]}
          value={input}
          onChangeText={setInput}
          placeholder="Ask your mentor..."
          placeholderTextColor={colors.text_tertiary}
          multiline
          maxLength={2000}
          onSubmitEditing={send}
          returnKeyType="send"
        />
        <TouchableOpacity onPress={send} disabled={sending || !input.trim()}
          style={[s.sendButton, { backgroundColor: input.trim() ? colors.brand_primary : colors.text_tertiary + '40' }]}>
          <Send size={18} color={input.trim() ? colors.brand_contrast : colors.text_tertiary} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors: any, spacing: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl3 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl3 },
  loadText: { fontSize: 14, marginTop: spacing.sm },
  hero: { borderRadius: radius.xl, padding: spacing.xl, marginBottom: spacing.lg },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroGreeting: { fontSize: 13, fontWeight: '500' },
  heroName: { fontSize: 22, fontWeight: '800' },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: spacing.md },
  subTitle: { fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  card: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.lg, marginBottom: spacing.lg },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  chatButton: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg, marginBottom: spacing.lg, gap: spacing.md },
  chatIconBox: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  chatButtonTitle: { fontSize: 15, fontWeight: '600' },
  chatButtonSub: { fontSize: 12, marginTop: 2 },
  nudgeCard: { flexDirection: 'row', alignItems: 'flex-start', borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.sm, gap: spacing.sm },
  nudgeText: { flex: 1, fontSize: 13, lineHeight: 19 },
  statRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: spacing.sm },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: '700' },
  statLabel: { fontSize: 11, fontWeight: '500', marginTop: 2 },
  trendRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.xs, gap: spacing.sm },
  trendSubject: { flex: 1, fontSize: 13, fontWeight: '600' },
  trendBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full },
  trendScore: { fontSize: 13, fontWeight: '600', minWidth: 36, textAlign: 'right' },
  riskBanner: { borderRadius: radius.md, flexDirection: 'row', padding: spacing.md, marginTop: spacing.md, alignItems: 'flex-start' },
  riskTitle: { fontSize: 13, fontWeight: '700' },
  riskFactor: { fontSize: 12, marginTop: 2 },
  reportDate: { fontSize: 12, marginBottom: spacing.sm },
  reportSummary: { fontSize: 13, lineHeight: 20 },
  genButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: radius.lg, marginBottom: spacing.lg, gap: spacing.sm },
  genButtonText: { fontSize: 15, fontWeight: '600' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.lg, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: '700', flex: 1, textAlign: 'center', marginHorizontal: spacing.md },
  emptyState: { alignItems: 'center', paddingVertical: spacing.xl3 },
  emptyTitle: { fontSize: 18, fontWeight: '700', marginTop: spacing.lg },
  emptySub: { fontSize: 13, marginTop: spacing.xs, textAlign: 'center', marginBottom: spacing.lg },
  sessionCard: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg, marginBottom: spacing.sm },
  sessionTitle: { fontSize: 14, fontWeight: '600' },
  sessionDate: { fontSize: 11, marginTop: 2 },
  messageBubble: { maxWidth: '80%', borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.sm, flexDirection: 'row', flexWrap: 'wrap' },
  messageText: { fontSize: 14, lineHeight: 21 },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', padding: spacing.sm, borderTopWidth: 1, gap: spacing.sm },
  textInput: { flex: 1, borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: spacing.md, paddingVertical: Platform.OS === 'ios' ? 12 : 8, fontSize: 14, maxHeight: 100 },
  sendButton: { width: 42, height: 42, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
});
